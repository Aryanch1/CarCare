package com.aryanmouli.carcare;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Calls Google Gemini (gemini-3.5-flash-lite) through the OpenAI-compatible
 * endpoint, asking for a dashboard-light decoding or a car-care answer
 * as strict JSON.
 *
 * <p>The API key comes from the GEMINI_API_KEY environment variable only —
 * it never appears in code, the repo, or the app, and it is never logged.
 * When no key is set, or the call fails, the caller falls back to the
 * rule-based demo decoder instead of failing the request.
 */
@Service
public class GeminiClient {

  private static final String DECODE_SYSTEM_PROMPT =
      "You are a careful car mechanic explaining a dashboard warning light or a car symptom to a driver. "
          + "Reply with ONLY a JSON object, no markdown fences, no extra text, with exactly these fields: "
          + "meaning (one or two plain sentences explaining what the light or symptom means), "
          + "urgency (exactly one of STOP_NOW, BOOK_SOON, MONITOR — STOP_NOW only if continuing to drive is unsafe, "
          + "BOOK_SOON if a shop visit is needed soon, MONITOR if it is safe to drive while watching it), "
          + "likelyCause (one sentence on the most common cause), "
          + "steps (an array of 2-4 short practical steps for the driver). "
          + "Use ONLY the light or symptom given. Never invent a fault code, a part number, a price, or a diagnosis you cannot support. "
          + "If the input is not a recognisable light or symptom, say so in meaning and use urgency MONITOR.";

  private static final String ASK_SYSTEM_PROMPT =
      "You are a careful car mechanic answering a driver's car-care question. "
          + "Reply with ONLY a JSON object, no markdown fences, no extra text, with exactly this field: "
          + "answer (a short, plain answer, 2-5 sentences). "
          + "Use only well-established car-care facts. Never invent a fault code, a part number, a price, or a diagnosis you cannot support. "
          + "If you do not know, say so and tell the driver to check the owner's manual and ask a mechanic. "
          + "Never advise driving on when a red warning light, burning smell, smoke, or serious noise is involved.";

  private final String apiKey;
  private final String model;
  private final String baseUrl;
  private final HttpClient http;
  private final ObjectMapper mapper;

  // @Autowired is required: the class also has a package-private
  // 5-arg constructor (used by unit tests), so without it Spring
  // falls back to looking for a no-arg constructor and boot fails.
  @Autowired
  public GeminiClient(
      @Value("${carcare.gemini.api-key:}") String apiKey,
      @Value("${carcare.gemini.model:gemini-3.5-flash-lite}") String model,
      @Value("${carcare.gemini.base-url:https://generativelanguage.googleapis.com/v1beta/openai/}")
          String baseUrl) {
    this(apiKey, model, baseUrl, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build(),
        new ObjectMapper());
  }

  GeminiClient(String apiKey, String model, String baseUrl, HttpClient http, ObjectMapper mapper) {
    this.apiKey = apiKey == null ? "" : apiKey.trim();
    this.model = model;
    this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    this.http = http;
    this.mapper = mapper;
  }

  public boolean isConfigured() {
    return !apiKey.isBlank();
  }

  public CarCareDtos.DecodeResponse decode(CarCareDtos.DecodeRequest req) throws Exception {
    if (!isConfigured()) {
      throw new IllegalStateException("GEMINI_API_KEY is not set");
    }
    String input = (req.lightId() != null && !req.lightId().isBlank())
        ? "Dashboard light: " + req.lightId().trim()
        : "Symptom: " + (req.symptom() == null ? "" : req.symptom().trim());
    String json = chat(DECODE_SYSTEM_PROMPT, input);
    JsonNode data = mapper.readTree(json);
    String meaning = data.path("meaning").asText("");
    String urgency = data.path("urgency").asText("MONITOR").trim().toUpperCase();
    if (!List.of("STOP_NOW", "BOOK_SOON", "MONITOR").contains(urgency)) urgency = "MONITOR";
    String likelyCause = data.path("likelyCause").asText("");
    List<String> steps = new java.util.ArrayList<>();
    for (JsonNode step : data.path("steps")) {
      if (step.isTextual() && !step.asText().isBlank()) steps.add(step.asText());
    }
    if (meaning.isBlank() || likelyCause.isBlank() || steps.isEmpty()) {
      throw new IllegalStateException("Gemini returned an incomplete decoding");
    }
    return new CarCareDtos.DecodeResponse(meaning, urgency, likelyCause, steps, "live");
  }

  public CarCareDtos.AskResponse ask(CarCareDtos.AskRequest req) throws Exception {
    if (!isConfigured()) {
      throw new IllegalStateException("GEMINI_API_KEY is not set");
    }
    String question = req.question() == null ? "" : req.question().trim();
    if (question.isBlank()) {
      throw new IllegalStateException("Empty question");
    }
    String json = chat(ASK_SYSTEM_PROMPT, question);
    JsonNode data = mapper.readTree(json);
    String answer = data.path("answer").asText("");
    if (answer.isBlank()) {
      throw new IllegalStateException("Gemini returned an empty answer");
    }
    return new CarCareDtos.AskResponse(answer, "live");
  }

  private String chat(String systemPrompt, String userText) throws Exception {
    String body = mapper.writeValueAsString(new ChatRequest(
        model,
        List.of(
            new ChatMessage("system", systemPrompt),
            new ChatMessage("user", userText)),
        0.3));
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create(baseUrl + "chat/completions"))
        .header("Content-Type", "application/json")
        .header("Authorization", "Bearer " + apiKey)
        .timeout(Duration.ofSeconds(30))
        .POST(HttpRequest.BodyPublishers.ofString(body))
        .build();
    HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
    if (response.statusCode() < 200 || response.statusCode() >= 300) {
      throw new IllegalStateException("Gemini returned HTTP " + response.statusCode());
    }
    JsonNode root = mapper.readTree(response.body());
    JsonNode content = root.path("choices").path(0).path("message").path("content");
    if (!content.isTextual()) {
      throw new IllegalStateException("Gemini returned no text content");
    }
    String json = content.asText().trim();
    if (json.startsWith("```")) {
      json = json.replaceFirst("(?s)^```(?:json)?\\s*", "").replaceFirst("(?s)\\s*```$", "");
    }
    return json;
  }

  private record ChatRequest(String model, List<ChatMessage> messages, double temperature) {}

  private record ChatMessage(String role, String content) {}
}

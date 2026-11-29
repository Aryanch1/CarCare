package com.aryanmouli.carcare;

import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * CarCare endpoints. POST /api/decode and POST /api/ask answer with a
 * live Gemini answer when GEMINI_API_KEY is set, and with the honest
 * rule-based demo answer otherwise — the app always says which mode
 * answered (source "live" or "demo").
 */
@RestController
public class CarCareController {

  private final GeminiClient gemini;
  private final LightDecoder decoder;

  public CarCareController(GeminiClient gemini, LightDecoder decoder) {
    this.gemini = gemini;
    this.decoder = decoder;
  }

  @GetMapping({"/health", "/api/health"})
  public Map<String, String> health() {
    return Map.of("status", "ok", "app", "carcare");
  }

  @PostMapping(value = "/api/decode", consumes = MediaType.APPLICATION_JSON_VALUE)
  public CarCareDtos.DecodeResponse decode(@RequestBody CarCareDtos.DecodeRequest request) {
    if (request == null) {
      return decoder.decode(null, null);
    }
    boolean hasInput = (request.lightId() != null && !request.lightId().isBlank())
        || (request.symptom() != null && !request.symptom().isBlank());
    if (!hasInput) {
      return decoder.decode(null, null);
    }
    if (gemini.isConfigured()) {
      try {
        return gemini.decode(request);
      } catch (Exception e) {
        // Live failed — fall through to the demo decoder, never fail the request.
      }
    }
    return decoder.decode(request.lightId(), request.symptom());
  }

  @PostMapping(value = "/api/ask", consumes = MediaType.APPLICATION_JSON_VALUE)
  public CarCareDtos.AskResponse ask(@RequestBody CarCareDtos.AskRequest request) {
    if (request == null || request.question() == null || request.question().isBlank()) {
      return decoder.answer(request == null ? null : request.question());
    }
    if (gemini.isConfigured()) {
      try {
        return gemini.ask(request);
      } catch (Exception e) {
        // Live failed — fall through to the demo answer, never fail the request.
      }
    }
    return decoder.answer(request.question());
  }
}

package com.aryanmouli.carcare;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;

class CarCareControllerTest {

  private CarCareController controller() {
    // No API key configured, so the controller must take the demo path.
    GeminiClient gemini = new GeminiClient("", "gemini-3.5-flash-lite",
        "https://generativelanguage.googleapis.com/v1beta/openai/",
        HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build(),
        new ObjectMapper());
    return new CarCareController(gemini, new LightDecoder());
  }

  @Test
  void healthReturnsOk() {
    Map<String, String> health = controller().health();
    assertEquals("ok", health.get("status"));
    assertEquals("carcare", health.get("app"));
  }

  @Test
  void decodeLightIdWithoutKeyReturnsDemo() {
    CarCareDtos.DecodeResponse r =
        controller().decode(new CarCareDtos.DecodeRequest("check-engine", null));
    assertEquals("demo", r.source());
    assertEquals("BOOK_SOON", r.urgency());
    assertNotNull(r.meaning());
    assertTrue(r.steps().size() >= 2);
  }

  @Test
  void decodeSymptomWithoutKeyReturnsDemo() {
    CarCareDtos.DecodeResponse r =
        controller().decode(new CarCareDtos.DecodeRequest(null, "grinding noise when braking"));
    assertEquals("demo", r.source());
    assertEquals("BOOK_SOON", r.urgency());
  }

  @Test
  void decodeStopNowLight() {
    CarCareDtos.DecodeResponse r =
        controller().decode(new CarCareDtos.DecodeRequest("oil-pressure", null));
    assertEquals("STOP_NOW", r.urgency());
    assertEquals("demo", r.source());
  }

  @Test
  void decodeUnknownFallsBack() {
    CarCareDtos.DecodeResponse r =
        controller().decode(new CarCareDtos.DecodeRequest("purple-zebra-light", null));
    assertEquals("demo", r.source());
    assertEquals("MONITOR", r.urgency());
  }

  @Test
  void decodeEmptyRequestStillAnswers() {
    CarCareDtos.DecodeResponse r =
        controller().decode(new CarCareDtos.DecodeRequest(null, null));
    assertEquals("demo", r.source());
    assertNotNull(r.meaning());
  }

  @Test
  void askWithoutKeyReturnsDemoAnswer() {
    CarCareDtos.AskResponse r =
        controller().ask(new CarCareDtos.AskRequest("What does the ABS light mean?"));
    assertEquals("demo", r.source());
    assertTrue(r.answer().toLowerCase().contains("anti-lock"));
  }

  @Test
  void askEmptyStillAnswers() {
    CarCareDtos.AskResponse r = controller().ask(new CarCareDtos.AskRequest(""));
    assertEquals("demo", r.source());
    assertNotNull(r.answer());
  }
}

package com.aryanmouli.carcare;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** Unit tests for the pure, framework-free LightDecoder. */
class LightDecoderTest {

  private final LightDecoder decoder = new LightDecoder();

  @Test
  void ruleBaseCoversTwentyLights() {
    assertTrue(LightDecoder.knownLightIds().size() >= 20,
        "expected at least 20 lights, got " + LightDecoder.knownLightIds());
    assertTrue(LightDecoder.knownLightIds().contains("check-engine"));
    assertTrue(LightDecoder.knownLightIds().contains("oil-pressure"));
    assertTrue(LightDecoder.knownLightIds().contains("ev-system"));
  }

  @Test
  void allLightsUseAValidUrgency() {
    Set<String> valid = Set.of("STOP_NOW", "BOOK_SOON", "MONITOR");
    for (String id : LightDecoder.knownLightIds()) {
      CarCareDtos.DecodeResponse r = decoder.decode(id, null);
      assertTrue(valid.contains(r.urgency()), id + " has urgency " + r.urgency());
      assertFalse(r.meaning().isBlank(), id);
      assertFalse(r.likelyCause().isBlank(), id);
      assertFalse(r.steps().isEmpty(), id);
      assertEquals("demo", r.source());
    }
  }

  @Test
  void checkEngineIsBookSoon() {
    CarCareDtos.DecodeResponse r = decoder.decode("check-engine", null);
    assertEquals("BOOK_SOON", r.urgency());
    assertEquals("demo", r.source());
    assertTrue(r.meaning().toLowerCase().contains("engine"));
  }

  @Test
  void oilPressureIsStopNow() {
    CarCareDtos.DecodeResponse r = decoder.decode("oil-pressure", null);
    assertEquals("STOP_NOW", r.urgency());
    assertTrue(r.steps().get(0).toLowerCase().contains("stop"));
  }

  @Test
  void tirePressureIsMonitor() {
    CarCareDtos.DecodeResponse r = decoder.decode("tire-pressure", null);
    assertEquals("MONITOR", r.urgency());
    assertTrue(r.meaning().toLowerCase().contains("tire") || r.meaning().toLowerCase().contains("tyre"));
  }

  @Test
  void lightIdAcceptsSpacesAndDisplayName() {
    assertEquals("STOP_NOW", decoder.decode("Oil Pressure", null).urgency());
    assertEquals("BOOK_SOON", decoder.decode("battery light", null).urgency());
    assertEquals("MONITOR", decoder.decode("washer fluid", null).urgency());
  }

  @Test
  void grindingNoiseSymptomIsBookSoon() {
    CarCareDtos.DecodeResponse r = decoder.decode(null, "grinding noise when braking");
    assertEquals("BOOK_SOON", r.urgency());
    assertEquals("demo", r.source());
    assertTrue(r.meaning().toLowerCase().contains("brake"));
  }

  @Test
  void burningSmellSymptomIsStopNow() {
    CarCareDtos.DecodeResponse r = decoder.decode(null, "burning smell and smoke from under the bonnet");
    assertEquals("STOP_NOW", r.urgency());
  }

  @Test
  void vibrationSymptomIsBookSoon() {
    CarCareDtos.DecodeResponse r = decoder.decode(null, "steering wheel vibration at highway speed");
    assertEquals("BOOK_SOON", r.urgency());
  }

  @Test
  void unknownInputFallsBackHonestly() {
    CarCareDtos.DecodeResponse r = decoder.decode("purple-zebra-light", null);
    assertEquals("MONITOR", r.urgency());
    assertEquals("demo", r.source());
    assertTrue(r.meaning().toLowerCase().contains("do not recognise"));
  }

  @Test
  void emptyInputFallsBackHonestly() {
    CarCareDtos.DecodeResponse r = decoder.decode(null, null);
    assertEquals("MONITOR", r.urgency());
    assertEquals("demo", r.source());
  }

  @Test
  void askKnownLightExplainsIt() {
    CarCareDtos.AskResponse r = decoder.answer("What does the coolant temperature light mean?");
    assertEquals("demo", r.source());
    assertTrue(r.answer().toLowerCase().contains("overheat"));
  }

  @Test
  void askUnknownDoesNotInvent() {
    CarCareDtos.AskResponse r = decoder.answer("What is the quantum flux capacitor warning?");
    assertEquals("demo", r.source());
    assertTrue(r.answer().toLowerCase().contains("cannot diagnose"));
  }

  @Test
  void askEmptyPromptsForAQuestion() {
    CarCareDtos.AskResponse r = decoder.answer("");
    assertEquals("demo", r.source());
    assertTrue(r.answer().toLowerCase().contains("dashboard"));
  }

  @Test
  void tyreSpellingMatchesTirePressureLight() {
    // The app's light id uses the "tyre" spelling; the backend must still match it.
    CarCareDtos.DecodeResponse r = decoder.decode("tyre-pressure", null);
    assertEquals("MONITOR", r.urgency());
    assertEquals("demo", r.source());
    assertTrue(r.meaning().toLowerCase().contains("under-inflated")
        || r.meaning().toLowerCase().contains("underinflated")
        || r.meaning().toLowerCase().contains("tyre")
        || r.meaning().toLowerCase().contains("tire"));
  }
}

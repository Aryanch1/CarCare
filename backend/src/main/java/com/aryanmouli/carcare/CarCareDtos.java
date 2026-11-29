package com.aryanmouli.carcare;

import java.util.List;

/** Request/response shapes for the CarCare service. */
public final class CarCareDtos {
  private CarCareDtos() {}

  public record DecodeRequest(String lightId, String symptom) {}

  public record DecodeResponse(
      String meaning,
      String urgency,
      String likelyCause,
      List<String> steps,
      String source) {}

  public record AskRequest(String question) {}

  public record AskResponse(String answer, String source) {}
}

package com.aryanmouli.carcare;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Pure rule-based dashboard-light decoder and car-care answerer.
 *
 * <p>No Spring (or any framework) dependencies: this class is plain
 * Java on purpose, so the app's on-device demo decoder can mirror
 * these exact rules. It never invents facts — every answer comes from
 * the fixed rule base below, and anything it does not recognise gets
 * an honest "unknown" answer that tells the driver to check the
 * owner's manual and see a mechanic.
 *
 * <p>Urgency values: {@code STOP_NOW} (stop driving as soon as it is
 * safe), {@code BOOK_SOON} (book a shop soon), {@code MONITOR}
 * (safe to drive, keep an eye on it). The app displays them as
 * "STOP NOW", "book a shop soon" and "safe to drive, monitor".
 */
public class LightDecoder {

  /** One entry in the dashboard-light rule base. */
  public record LightEntry(
      String id,
      String displayName,
      String meaning,
      String urgency,
      String likelyCause,
      List<String> steps,
      List<String> keywords) {}

  /** One symptom rule, matched by keyword in free text. */
  private record SymptomRule(
      String meaning,
      String urgency,
      String likelyCause,
      List<String> steps,
      List<String> keywords) {}

  static final List<LightEntry> LIGHTS = List.of(
      new LightEntry("check-engine", "Check engine",
          "The engine management system found a fault. A steady light usually means an emissions or sensor fault; a flashing light means the engine is misfiring.",
          "BOOK_SOON",
          "Common causes are a loose fuel cap, a faulty oxygen sensor, worn spark plugs, or an ignition-coil fault.",
          List.of("If the light is flashing, or the engine shakes badly, pull over safely and stop driving.",
              "Check that the fuel cap is tight, then drive gently and avoid high revs.",
              "Book a diagnostic scan soon — a shop can read the exact fault code."),
          List.of("check engine", "engine light", "malfunction indicator", "mil")),
      new LightEntry("oil-pressure", "Oil pressure",
          "Engine oil pressure is too low. The engine is not getting the lubrication it needs.",
          "STOP_NOW",
          "Low oil level, an oil leak, a failing oil pump, or a faulty oil-pressure sensor.",
          List.of("Stop the car as soon as it is safe — do not keep driving.",
              "Check the oil level with the dipstick once the engine has cooled a little.",
              "Do not top up and drive on if the light stays on; have the car towed to a shop."),
          List.of("oil pressure", "oil light", "oil can", "low oil pressure")),
      new LightEntry("battery", "Battery / charging",
          "The charging system is not charging the battery while the engine runs.",
          "BOOK_SOON",
          "A worn drive belt, a failing alternator, corroded battery terminals, or an old battery.",
          List.of("Turn off air conditioning, heated seats and other extras to save charge.",
              "Drive to a shop soon — the car may not restart once switched off.",
              "Have the battery and alternator tested before replacing parts."),
          List.of("battery", "charging", "alternator")),
      new LightEntry("tire-pressure", "Tire pressure (TPMS)",
          "One or more tires is under-inflated.",
          "MONITOR",
          "A slow leak, a puncture, or pressure dropping in cold weather.",
          List.of("Check all four tire pressures (including the spare) against the sticker on the driver's door frame.",
              "Inflate to the recommended pressure and drive a short distance — the light should clear.",
              "If one tire keeps losing pressure, book a tire check for a puncture."),
          List.of("tire pressure", "tyre pressure", "tpms", "low tire", "low tyre")),
      new LightEntry("abs", "ABS",
          "The anti-lock braking system has a fault. Normal brakes still work, but ABS may not help in a hard stop.",
          "BOOK_SOON",
          "A faulty wheel-speed sensor, damaged ABS wiring, or low brake fluid.",
          List.of("Drive carefully and leave extra braking distance, especially in rain.",
              "Book a shop soon to have the ABS fault code read.",
              "If the brake warning light is on at the same time, stop driving and get help."),
          List.of("abs", "anti-lock", "antilock")),
      new LightEntry("brake", "Brake system",
          "There is a fault in the braking system, or the parking brake is on.",
          "STOP_NOW",
          "Low brake fluid, worn brake pads, a brake-fluid leak, or the parking brake left engaged.",
          List.of("First check the parking brake is fully released.",
              "If the light stays on, do not keep driving — brake fluid loss can mean the brakes fail.",
              "Check for fluid under the car and have the car towed to a shop."),
          List.of("brake warning", "brake system", "brake light", "parking brake", "handbrake")),
      new LightEntry("coolant-temp", "Coolant temperature",
          "The engine is overheating.",
          "STOP_NOW",
          "Low coolant, a coolant leak, a stuck thermostat, or a failed cooling fan or water pump.",
          List.of("Pull over safely, switch the engine off and let it cool for at least 30 minutes.",
              "Never open the coolant cap on a hot engine.",
              "Check the coolant level only once cool, and have the car towed if the light comes back."),
          List.of("coolant", "temperature", "overheating", "engine hot", "temp light", "thermometer")),
      new LightEntry("airbag", "Airbag / SRS",
          "The airbag system has a fault and an airbag may not deploy in a crash.",
          "BOOK_SOON",
          "A faulty crash sensor, a clock-spring fault in the steering wheel, or a loose connector under a seat.",
          List.of("The car is safe to drive to a shop, but the airbags may not protect you in a crash.",
              "Book a shop soon to have the SRS fault code read.",
              "Do not try to remove or test airbag parts yourself."),
          List.of("airbag", "srs")),
      new LightEntry("transmission", "Transmission",
          "The transmission has a fault — it may shift roughly, slip, or go into limp mode.",
          "BOOK_SOON",
          "Low or old transmission fluid, a faulty shift solenoid, or a transmission sensor fault.",
          List.of("Drive gently and avoid towing or hard acceleration.",
              "Check the transmission fluid level if your car has a dipstick for it.",
              "Book a transmission specialist soon — driving on can make the repair much more expensive."),
          List.of("transmission", "gearbox", "gear warning")),
      new LightEntry("power-steering", "Power steering",
          "Power steering assistance is reduced or lost, so the wheel will feel heavy.",
          "BOOK_SOON",
          "Low power-steering fluid, a leak, a failing steering pump, or an electric steering-motor fault.",
          List.of("Expect much heavier steering, especially at low speed and when parking.",
              "Check the power-steering fluid level if your car has a reservoir.",
              "Book a shop soon — do not drive far if steering feels stiff or jerky."),
          List.of("power steering", "steering wheel", "eps")),
      new LightEntry("traction-control", "Traction control",
          "Traction control is off or has a fault. A flashing light while driving usually just means it is working on a slippery surface.",
          "MONITOR",
          "A wheel-speed sensor fault, or the system was switched off by the driver.",
          List.of("If it only flashes on slippery roads, that is normal — the system is working.",
              "If it stays on, check the traction-control button was not pressed by mistake.",
              "If it stays on with the ABS light, book a shop soon."),
          List.of("traction", "tcs", "slip", "skid")),
      new LightEntry("fuel-cap", "Loose fuel cap",
          "The fuel cap is loose, missing, or not sealing, so fuel vapour is escaping.",
          "MONITOR",
          "A loose or cracked fuel cap, or a cap that was not clicked shut after refuelling.",
          List.of("Remove the cap and refit it until it clicks.",
              "The light (often the check-engine light) may take a few drives to clear.",
              "If it does not clear, replace the cap — it is a cheap part."),
          List.of("fuel cap", "gas cap", "loose cap")),
      new LightEntry("glow-plug", "Glow plug (diesel)",
          "A glow plug or the diesel pre-heating system has a fault.",
          "BOOK_SOON",
          "A worn glow plug, a faulty glow-plug relay, or a control-module fault (diesel engines only).",
          List.of("The car may be hard to start, especially when cold.",
              "Book a shop soon — a faulty glow plug can damage the engine over time.",
              "If the light flashes while driving, get it checked promptly."),
          List.of("glow plug", "glowplug", "diesel preheat")),
      new LightEntry("lane-departure", "Lane departure",
          "The lane-departure warning system is off or has a fault.",
          "MONITOR",
          "A dirty or blocked windscreen camera, faded lane markings, or a sensor fault.",
          List.of("Clean the windscreen around the camera behind the rear-view mirror.",
              "The system needs clear lane markings to work — it may switch off on worn roads.",
              "If it stays off with a clean camera, book a shop check."),
          List.of("lane departure", "lane assist", "lane keeping", "ldw")),
      new LightEntry("oil-change", "Oil change / service reminder",
          "Routine service is due — an oil change or scheduled maintenance reminder.",
          "MONITOR",
          "The car has reached its scheduled service mileage or time interval.",
          List.of("This is a reminder, not a fault — the car is safe to drive.",
              "Book a service soon and have the oil and filter changed.",
              "The reminder is reset by the shop after the service."),
          List.of("oil change", "service reminder", "service due", "maintenance required", "wrench", "spanner")),
      new LightEntry("washer-fluid", "Washer fluid low",
          "Windscreen washer fluid is low.",
          "MONITOR",
          "The washer-fluid reservoir needs topping up.",
          List.of("Top up the washer fluid with proper screenwash, not plain water in freezing weather.",
              "Check for leaks under the reservoir if it empties again quickly."),
          List.of("washer fluid", "windscreen washer", "windshield washer")),
      new LightEntry("door-ajar", "Door ajar",
          "A door, the boot/trunk, or the bonnet/hood is not fully closed.",
          "MONITOR",
          "A door or the boot was not shut properly, or a door switch is stuck.",
          List.of("Stop safely and open and firmly close each door, the boot and the bonnet.",
              "If the light stays on with everything shut, a door switch may need replacing."),
          List.of("door ajar", "door open", "boot open", "trunk open", "hood open", "bonnet open")),
      new LightEntry("seatbelt", "Seatbelt reminder",
          "A seatbelt is not fastened.",
          "MONITOR",
          "An occupant has not fastened their seatbelt, or something heavy is on a seat.",
          List.of("Fasten every seatbelt before driving.",
              "Remove heavy bags from passenger seats if no one is sitting there."),
          List.of("seatbelt", "seat belt")),
      new LightEntry("four-wheel-drive", "4WD / AWD",
          "The four-wheel-drive system has a fault or is overheating.",
          "BOOK_SOON",
          "Low transfer-case fluid, an overheated 4WD coupling after long use on dry roads, or a sensor fault.",
          List.of("If you have been driving in 4WD on dry tarmac, switch back to 2WD and let it cool.",
              "Book a shop soon if the light stays on in normal driving."),
          List.of("4wd", "four wheel drive", "awd", "all wheel drive")),
      new LightEntry("ev-system", "EV / hybrid system",
          "The electric-drive or hybrid system has a fault.",
          "BOOK_SOON",
          "A high-voltage battery or inverter fault, a charging-system fault, or a hybrid-system sensor fault.",
          List.of("Drive gently to a shop soon — the car may switch to reduced power.",
              "Do not open any orange high-voltage cables or covers yourself.",
              "If you smell burning or see smoke, pull over safely and call emergency services."),
          List.of("ev system", "hybrid system", "electric vehicle", "ready light", "hybrid warning"))
  );

  static final List<SymptomRule> SYMPTOMS = List.of(
      new SymptomRule("Grinding or metal-on-metal noise, usually when braking — the brake pads may be worn down to metal.",
          "BOOK_SOON",
          "Worn brake pads, or a stone caught between the pad and the disc.",
          List.of("Book a brake check very soon — grinding means the discs are being damaged.",
              "Drive gently and avoid hard braking until it is checked.",
              "If braking feels weak or the pedal vibrates badly, stop driving and get help."),
          List.of("grinding", "metal on metal", "grinding noise")),
      new SymptomRule("Squealing or squeaking noise when braking — the brake pads may be worn, glazed, or dusty.",
          "BOOK_SOON",
          "Worn brake pads (the wear indicator squeals on purpose), or glazed pads or discs.",
          List.of("Book a brake inspection soon.",
              "Note whether the squeal happens only when braking, or all the time — tell the shop."),
          List.of("squeal", "squealing", "squeak when braking")),
      new SymptomRule("Knocking or rattling from the engine — this can be serious engine damage.",
          "STOP_NOW",
          "Low oil, worn engine bearings, or a fuel/ignition problem causing knock.",
          List.of("Stop driving as soon as it is safe if the knock is loud or the oil light is on.",
              "Check the oil level once the engine has cooled a little.",
              "Have the car towed to a shop rather than driving on."),
          List.of("knock", "knocking", "rattling engine", "engine rattle")),
      new SymptomRule("Burning smell or smoke — something is overheating.",
          "STOP_NOW",
          "An oil or coolant leak dripping onto a hot part, a slipping belt, or an electrical fault.",
          List.of("Pull over safely, switch off and move away from the car if there is smoke.",
              "Do not open the bonnet if there is smoke or flame — call emergency services.",
              "Have the car towed; do not drive on."),
          List.of("burning smell", "burning", "smoke", "smell smoke")),
      new SymptomRule("Sweet smell or steam — coolant may be leaking.",
          "BOOK_SOON",
          "A coolant leak from a hose, the radiator, or the heater.",
          List.of("Check the coolant level once the engine is cool, and top up only with the right coolant.",
              "Book a shop soon — a coolant leak leads to overheating.",
              "If the temperature gauge climbs, stop and let the engine cool."),
          List.of("sweet smell", "coolant smell", "steam", "antifreeze smell")),
      new SymptomRule("Rotten-egg or sulphur smell from the exhaust.",
          "BOOK_SOON",
          "A failing catalytic converter, or the engine running too rich.",
          List.of("Book a shop soon for an emissions and exhaust check.",
              "Note whether fuel use has gone up — tell the shop."),
          List.of("rotten egg", "sulfur smell", "sulphur smell", "egg smell")),
      new SymptomRule("Vibration or shaking at speed, or through the steering wheel.",
          "BOOK_SOON",
          "Unbalanced wheels, a damaged tire, worn suspension, or a bent wheel.",
          List.of("Check the tires for bulges, cuts, or uneven wear.",
              "Book a wheel-balance and alignment check soon.",
              "Slow down if the shaking is strong — a damaged tire can fail."),
          List.of("vibration", "vibrating", "shaking", "shakes", "wobble", "steering wheel shakes")),
      new SymptomRule("The car will not start, or cranks slowly.",
          "BOOK_SOON",
          "A flat or old battery, corroded terminals, a faulty starter motor, or no fuel.",
          List.of("Check the battery terminals are clean and tight.",
              "Try a jump start from another car or a jump pack if you know how.",
              "If it still will not start, call roadside assistance."),
          List.of("won't start", "will not start", "wont start", "not starting", "dead battery", "cranks slowly", "click when starting")),
      new SymptomRule("Clicking noise when turning the steering wheel.",
          "BOOK_SOON",
          "A worn CV joint (front-wheel-drive cars) or low power-steering fluid.",
          List.of("Book a shop soon — a worn CV joint gets worse and can fail.",
              "Note whether the click happens on full lock or on every turn."),
          List.of("clicking when turning", "click when turning", "clicking noise")),
      new SymptomRule("A puddle or drip of fluid under the car.",
          "BOOK_SOON",
          "An oil, coolant, brake-fluid, or transmission-fluid leak. Clear water under the car on a hot day is usually just air-conditioning condensation and is normal.",
          List.of("Note the colour and position: red is usually transmission fluid, green/orange is coolant, dark brown/black is oil.",
              "Check the oil and coolant levels.",
              "Book a shop soon — do not drive far if fluid is leaking fast."),
          List.of("leak", "leaking", "puddle", "fluid under", "drip under")),
      new SymptomRule("Squealing noise when the engine starts or when accelerating.",
          "BOOK_SOON",
          "A worn or loose drive belt, or a failing belt tensioner.",
          List.of("Book a shop soon — a snapped belt stops the alternator, water pump and power steering.",
              "Do not spray belt dressing as a fix; the belt needs checking or replacing."),
          List.of("squeal on start", "belt squeal", "squealing belt")),
      new SymptomRule("The car pulls to one side while driving or braking.",
          "BOOK_SOON",
          "Uneven tire pressure, a sticking brake calliper, or wheel-alignment trouble.",
          List.of("Check all tire pressures first — a low tire on one side causes pulling.",
              "Book an alignment and brake check soon.",
              "If it pulls hard under braking, get it checked promptly."),
          List.of("pulls to one side", "pulling to", "pulls left", "pulls right", "drifts to one side"))
  );

  static String normalize(String value) {
    if (value == null) return "";
    return value.toLowerCase(Locale.ROOT)
        .replace('_', ' ')
        .replace('-', ' ')
        .replaceAll("[^a-z0-9 ]", " ")
        .replaceAll("\\s+", " ")
        .trim();
  }

  static String normalizeId(String value) {
    return normalize(value).replace(' ', '-');
  }

  /** Decode a dashboard light and/or a free-text symptom. */
  public CarCareDtos.DecodeResponse decode(String lightId, String symptom) {
    String lightNorm = normalize(lightId);
    if (!lightNorm.isBlank()) {
      LightEntry match = findLight(lightNorm);
      if (match != null) return toResponse(match);
    }
    String symptomNorm = normalize(symptom);
    if (!symptomNorm.isBlank()) {
      // A symptom that names a light (e.g. "oil light is on") wins first.
      LightEntry lightInSymptom = findLight(symptomNorm);
      if (lightInSymptom != null) return toResponse(lightInSymptom);
      SymptomRule rule = findSymptom(symptomNorm);
      if (rule != null) {
        return new CarCareDtos.DecodeResponse(
            rule.meaning(), rule.urgency(), rule.likelyCause(), rule.steps(), "demo");
      }
    }
    String what = !lightNorm.isBlank() ? lightId.trim()
        : !symptomNorm.isBlank() ? symptom.trim() : "that light or symptom";
    return new CarCareDtos.DecodeResponse(
        "I do not recognise " + what + " — it is not in my list of common dashboard lights and symptoms.",
        "MONITOR",
        "Unknown — this needs a visual check against the owner's manual, not a guess.",
        List.of("Check the owner's manual for the exact symbol or description.",
            "If the car drives normally with no other warning, book a mechanic and describe exactly what you see or hear.",
            "If the car makes a loud noise, smells of burning, smokes, or a red warning light is on, pull over safely and stop driving."),
        "demo");
  }

  /** Answer a free-text car question from the same rule base. */
  public CarCareDtos.AskResponse answer(String question) {
    String norm = normalize(question);
    if (norm.isBlank()) {
      return new CarCareDtos.AskResponse(
          "Ask me about a dashboard warning light (for example, the check-engine light) or a symptom (for example, a grinding noise when braking), and I will explain what it usually means and what to do next.",
          "demo");
    }
    LightEntry light = findLight(norm);
    if (light != null) {
      return new CarCareDtos.AskResponse(
          light.displayName() + ": " + light.meaning() + " Likely cause: " + light.likelyCause()
              + " What to do: " + String.join(" ", light.steps()),
          "demo");
    }
    SymptomRule rule = findSymptom(norm);
    if (rule != null) {
      return new CarCareDtos.AskResponse(
          rule.meaning() + " Likely cause: " + rule.likelyCause()
              + " What to do: " + String.join(" ", rule.steps()),
          "demo");
    }
    return new CarCareDtos.AskResponse(
        "I cannot diagnose that from the information given — it is not in my list of common dashboard lights and symptoms, and I will not guess. "
            + "Check the owner's manual for the exact symbol, note when it happens and whether any other warning light is on, "
            + "and ask a mechanic to look at it. If the car makes a loud noise, smells of burning, smokes, or a red warning light is on, "
            + "pull over safely and stop driving.",
        "demo");
  }

  private static CarCareDtos.DecodeResponse toResponse(LightEntry entry) {
    return new CarCareDtos.DecodeResponse(
        entry.meaning(), entry.urgency(), entry.likelyCause(), entry.steps(), "demo");
  }

  static LightEntry findLight(String normalizedText) {
    if (normalizedText == null || normalizedText.isBlank()) return null;
    String idForm = normalizedText.replace(' ', '-');
    for (LightEntry entry : LIGHTS) {
      if (entry.id().equals(idForm) || entry.id().equals(normalizedText)) return entry;
    }
    for (LightEntry entry : LIGHTS) {
      for (String keyword : entry.keywords()) {
        if (normalizedText.contains(keyword)) return entry;
      }
      if (normalizedText.contains(normalize(entry.displayName()))) return entry;
    }
    return null;
  }

  static SymptomRule findSymptom(String normalizedText) {
    if (normalizedText == null || normalizedText.isBlank()) return null;
    for (SymptomRule rule : SYMPTOMS) {
      for (String keyword : rule.keywords()) {
        if (normalizedText.contains(keyword)) return rule;
      }
    }
    return null;
  }

  /** All known light ids, for tests and for the app's light picker. */
  public static List<String> knownLightIds() {
    List<String> ids = new ArrayList<>();
    for (LightEntry entry : LIGHTS) ids.add(entry.id());
    return List.copyOf(ids);
  }
}

# CarCare backend

Spring Boot 3.3.5 (Java 17) service that decodes dashboard warning lights and answers car-care questions. Copyright (c) Aryanmouli Cherupalli.

Endpoints:

- `GET /health` — `{ "status": "ok", "app": "carcare" }` (`/api/health` also works).
- `POST /api/decode` — `{ "lightId": "check-engine" }` or `{ "symptom": "grinding noise when braking" }` →
  `{ "meaning": "...", "urgency": "STOP_NOW" | "BOOK_SOON" | "MONITOR", "likelyCause": "...", "steps": ["..."], "source": "demo" | "live" }`.
  The app displays the urgencies as "STOP NOW", "book a shop soon" and "safe to drive, monitor".
  If `lightId` matches a known light the rule base is used; otherwise the text is treated as a symptom.
  Unknown lights/symptoms get an honest fallback (`MONITOR`, "I do not recognise ...") that never invents a diagnosis.
- `POST /api/ask` — `{ "question": "What does the ABS light mean?" }` → `{ "answer": "...", "source": "demo" | "live" }`.

## Live vs demo

- **Live** (`source: "live"`): when `GEMINI_API_KEY` is set, the request goes to Google Gemini (`gemini-3.5-flash-lite`) through the OpenAI-compatible endpoint `https://generativelanguage.googleapis.com/v1beta/openai/`. The key comes from the environment only — never from code or the repo, and it is never logged. Optional overrides: `CARCARE_GEMINI_MODEL`, `CARCARE_GEMINI_BASE_URL` (also see `application.properties`).
- **Demo** (`source: "demo"`): when no key is set, or the AI call fails, the endpoint still answers from the built-in rule base in `LightDecoder` — 20 common dashboard lights (check engine, oil pressure, battery, tire pressure, ABS, brake, coolant temp, airbag, transmission, power steering, traction control, fuel cap, glow plug, lane departure, oil change/service reminder, washer fluid, door ajar, seatbelt, 4WD, EV/hybrid system) plus symptom rules (noises, smells, vibrations, leaks, starting trouble). The app always says which mode the answer came from.

`LightDecoder` is a pure Java class with no Spring dependencies, so the app's on-device demo decoder can mirror these exact rules.

## Run

```sh
cd backend
./mvnw spring-boot:run        # serves on http://localhost:8080
```

With a key, start with `GEMINI_API_KEY=... ./mvnw spring-boot:run` (or set it in the environment another way — never put it in a file in this repo).

## Tests

```sh
./mvnw test   # 23 tests: LightDecoder (14), CarCareController (8), context load (1)
```

`CarCareApplicationTests` boots the whole context with no API key set, so a wiring mistake (e.g. an ambiguous `GeminiClient` constructor) fails the suite instead of failing at first real boot.

## Offline build in this sandbox

This VM blocks all TCP from Java processes, so plain `mvn` cannot reach Maven Central — even through the egress proxy, and even to localhost. Dependencies are therefore resolved by a Python helper that downloads them with `curl` (which does go through the proxy) into the local repo:

```sh
python3 ~/tools/mvn-resolve.py backend/pom.xml \
  commons-io:commons-io:2.15.1 \
  org.apache.maven.surefire:surefire-junit-platform:3.2.5 \
  org.junit.platform:junit-platform-launcher:1.10.5 \
  org.apache.maven.plugins:maven-wrapper-plugin:3.2.0 \
  org.apache.maven.plugins:maven-jar-plugin:3.4.2 \
  org.tomlj:tomlj:1.0.0 \
  org.apache.maven.plugins:maven-shade-plugin:3.5.0
JAVA_HOME=/home/hatch/tools/jdk-17.0.21+9 ./mvnw -o -Dmaven.repo.local=/home/hatch/.m2/repository test
```

The extra roots are artifacts Maven resolves at runtime rather than from a POM edge: the Surefire JUnit Platform provider + launcher, the Maven-core 3.9.9 transitive `commons-io`, the wrapper/jar plugins, and the `repackage` goal's `tomlj` + `maven-shade-plugin`. The resolver applies the nearest dependencyManagement per tree (app BOM first, then each plugin's own), inherits parent `<dependencies>`, and skips test-scoped transitive deps. On a normal machine none of this is needed.

Two environment notes:

- The wrapper needs its Maven distribution zip pre-seeded here, because the Java downloader cannot use the network: `~/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/apache-maven-3.9.9-bin.zip`. On a normal machine the wrapper downloads it on first run. This shell runs as root, so Java's `user.home` is `/root` — copy the zip there too if it is missing: `mkdir -p /root/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/ && cp /home/hatch/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/apache-maven-3.9.9-bin.zip /root/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/`.
- This shell runs as root, so Java's `user.home` is `/root` and the wrapper's default local repo would be `/root/.m2/repository` (which does not hold the resolved artifacts). Pass the repo explicitly: `./mvnw -o -Dmaven.repo.local=/home/hatch/.m2/repository test`. On a normal machine none of this is needed.
- The default `java` in this VM is a JRE-only install, so the compiler plugin fails with "release version 17 not supported" unless the Temurin 17 JDK is used: prefix every `./mvnw` call with `JAVA_HOME=/home/hatch/tools/jdk-17.0.21+9` (and run the jar with that JDK's `java` too). On a normal machine with a JDK 17 on PATH none of this is needed.

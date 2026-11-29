package com.aryanmouli.carcare;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

/**
 * CarCare backend: decodes dashboard warning lights and answers
 * car-care questions. Copyright (c) Aryanmouli Cherupalli.
 */
@SpringBootApplication
public class CarCareApplication {
  public static void main(String[] args) {
    SpringApplication.run(CarCareApplication.class, args);
  }

  /**
   * LightDecoder is a plain Java class with no Spring dependencies, so
   * the app's on-device demo decoder can mirror it exactly. It is
   * exposed as a bean here so the controller can receive it by
   * constructor injection.
   */
  @Bean
  public LightDecoder lightDecoder() {
    return new LightDecoder();
  }
}

package br.com.bipe;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BipeApplication {

    public static void main(String[] args) {
        SpringApplication.run(BipeApplication.class, args);
    }
}

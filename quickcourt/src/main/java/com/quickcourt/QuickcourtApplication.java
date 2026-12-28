package com.quickcourt;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class QuickcourtApplication {

	public static void main(String[] args) {
		SpringApplication.run(QuickcourtApplication.class, args);
	}

}

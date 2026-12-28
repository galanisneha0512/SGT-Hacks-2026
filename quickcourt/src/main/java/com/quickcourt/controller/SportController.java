package com.quickcourt.controller;

import com.quickcourt.dto.SportResponse;
import com.quickcourt.repository.SportRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/sports")
public class SportController {

    private final SportRepository sportRepository;

    public SportController(SportRepository sportRepository) {
        this.sportRepository = sportRepository;
    }

    @GetMapping
    public ResponseEntity<List<SportResponse>> listSports() {
        return ResponseEntity.ok(sportRepository.findAllActive());
    }
}

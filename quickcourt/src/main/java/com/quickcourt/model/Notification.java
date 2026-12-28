package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Notification {

    private Long notificationId;
    private Long userId;
    private String title;
    private String message;
    private String notificationType;
    private Long referenceId;
    private boolean read;
    private LocalDateTime createdAt;
}

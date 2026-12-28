package com.quickcourt.service;

import com.quickcourt.dto.NotificationResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public void notify(Long userId, String title, String message, String type, Long referenceId) {
        notificationRepository.save(userId, title, message, type, referenceId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationResponse> getMyNotifications(Long userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<NotificationResponse> items = notificationRepository
                .findByUserId(userId, safePage, safeSize)
                .stream()
                .map(NotificationResponse::from)
                .toList();

        long totalItems = notificationRepository.countByUserId(userId);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countUnread(userId);
    }

    @Transactional
    public void markRead(Long notificationId, Long userId) {
        int updated = notificationRepository.markRead(notificationId, userId);
        if (updated == 0) {
            throw new ResourceNotFoundException("Notification not found with ID: " + notificationId);
        }
    }

    @Transactional
    public int markAllRead(Long userId) {
        return notificationRepository.markAllRead(userId);
    }
}

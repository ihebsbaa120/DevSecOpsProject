package com.devsecops.taskflow.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * What a client is allowed to send. Using a separate request object (instead of
 * binding straight to the entity) prevents mass-assignment of id, createdAt, etc.
 */
public record TaskRequest(
        @NotBlank(message = "title is required")
        @Size(max = 120, message = "title must be at most 120 characters")
        String title,

        @Size(max = 1000, message = "description must be at most 1000 characters")
        String description,

        Task.Priority priority,

        Boolean done
) {
}

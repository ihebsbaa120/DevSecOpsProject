package com.devsecops.taskflow.task;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Business logic for tasks. Also publishes custom business metrics
 * (taskflow_tasks_*) that Prometheus scrapes and Grafana displays.
 */
@Service
public class TaskService {

    private final TaskRepository repository;
    private final Counter createdCounter;
    private final Counter completedCounter;
    private final Counter deletedCounter;

    public TaskService(TaskRepository repository, MeterRegistry registry) {
        this.repository = repository;
        this.createdCounter = Counter.builder("taskflow.tasks.added") // "_created" is a reserved suffix in Prometheus
                .description("Number of tasks created").register(registry);
        this.completedCounter = Counter.builder("taskflow.tasks.completed")
                .description("Number of tasks marked as done").register(registry);
        this.deletedCounter = Counter.builder("taskflow.tasks.deleted")
                .description("Number of tasks deleted").register(registry);
        Gauge.builder("taskflow.tasks.open", repository, r -> r.countByDone(false))
                .description("Tasks that are not done yet").register(registry);
    }

    @Transactional(readOnly = true)
    public List<Task> findAll() {
        return repository.findAllByOrderByDoneAscCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public Task findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    @Transactional
    public Task create(TaskRequest request) {
        Task task = new Task();
        apply(task, request);
        Task saved = repository.save(task);
        createdCounter.increment();
        return saved;
    }

    @Transactional
    public Task update(Long id, TaskRequest request) {
        Task task = findById(id);
        apply(task, request);
        return task;
    }

    @Transactional
    public void delete(Long id) {
        Task task = findById(id);
        repository.delete(task);
        deletedCounter.increment();
    }

    private void apply(Task task, TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description() == null ? null : request.description().trim());
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        if (request.done() != null && request.done() != task.isDone()) {
            task.setDone(request.done());
            task.setCompletedAt(request.done() ? Instant.now() : null);
            if (request.done()) {
                completedCounter.increment();
            }
        }
    }
}

package com.astra.support;

import com.astra.user.application.port.in.UserResponse;
import com.astra.user.application.port.out.CreateUserPort;
import com.astra.user.application.port.out.HandlePort;
import com.astra.user.application.port.out.PasswordHasherPort;
import com.astra.user.application.port.out.PublishUserRegisteredPort;
import com.astra.user.domain.User;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth/test-support")
class TestRegisterController {

    record Request(String name, String email, String password, Boolean acceptTerms) {
    }

    private final PasswordHasherPort hasher;
    private final CreateUserPort createUserPort;
    private final HandlePort handlePort;
    private final PublishUserRegisteredPort publisher;
    private final Clock clock;

    TestRegisterController(PasswordHasherPort hasher, CreateUserPort createUserPort, HandlePort handlePort,
                           PublishUserRegisteredPort publisher, Clock clock) {
        this.hasher = hasher;
        this.createUserPort = createUserPort;
        this.handlePort = handlePort;
        this.publisher = publisher;
        this.clock = clock;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    UserResponse register(@RequestBody Request request) {
        User user = User.register(request.name(), request.email(), hasher.hash(request.password()),
                freeTag(request.name()));
        if (Boolean.TRUE.equals(request.acceptTerms())) {
            user.acceptTerms(OffsetDateTime.now(clock));
        }
        User created = createUserPort.create(user);
        publisher.publish(created.getId());
        return UserResponse.from(created);
    }

    private String freeTag(String name) {
        String tag;
        do {
            tag = "%04d".formatted(ThreadLocalRandom.current().nextInt(10000));
        } while (handlePort.isTaken(name, tag));
        return tag;
    }
}

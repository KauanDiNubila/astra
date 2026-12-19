package com.astra.user.application.port.in;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;
import org.junit.jupiter.api.Test;

class UserCommandsTest {

    private static final UUID USER = UUID.randomUUID();
    private static final String PASSWORD = "Xk9$mQ2vN8pL4wR7";

    @Test
    void perfilESenhaNovaSeguemAsMesmasRegras() {
        assertThat(new UpdateProfileCommand(USER, "Ok", null).bio()).isNull();
        assertThatThrownBy(() -> new UpdateProfileCommand(USER, "Com#", null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new UpdateProfileCommand(USER, "Ok", "b".repeat(81)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ChangePasswordCommand(USER, PASSWORD, "curta"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(new ChangePasswordCommand(USER, "qualquer", PASSWORD).newPassword()).isEqualTo(PASSWORD);
    }

    @Test
    void resumoMontaOHandleComATag() {
        assertThat(new UserSummary(USER, "Ana", "0042", null, false).handle()).isEqualTo("Ana#0042");
    }
}

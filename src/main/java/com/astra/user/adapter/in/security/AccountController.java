package com.astra.user.adapter.in.security;

import com.astra.shared.CurrentUserProvider;
import com.astra.user.application.port.in.ChangePasswordUseCase;
import com.astra.user.application.port.in.DeleteOwnAccountUseCase;
import com.astra.user.application.port.in.IssueRefreshTokenUseCase;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AccountController {

    private final DeleteOwnAccountUseCase deleteOwnAccountUseCase;
    private final ChangePasswordUseCase changePasswordUseCase;
    private final IssueRefreshTokenUseCase issueRefreshTokenUseCase;
    private final RefreshTokenCookie refreshTokenCookie;
    private final CurrentUserProvider currentUserProvider;

    AccountController(DeleteOwnAccountUseCase deleteOwnAccountUseCase, ChangePasswordUseCase changePasswordUseCase,
                      IssueRefreshTokenUseCase issueRefreshTokenUseCase, RefreshTokenCookie refreshTokenCookie,
                      CurrentUserProvider currentUserProvider) {
        this.deleteOwnAccountUseCase = deleteOwnAccountUseCase;
        this.changePasswordUseCase = changePasswordUseCase;
        this.issueRefreshTokenUseCase = issueRefreshTokenUseCase;
        this.refreshTokenCookie = refreshTokenCookie;
        this.currentUserProvider = currentUserProvider;
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteAccount(@Valid @RequestBody DeleteAccountRequest request, HttpServletResponse response) {
        deleteOwnAccountUseCase.delete(request.toCommand(currentUserProvider.currentUserId()));
        refreshTokenCookie.clear(response);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@Valid @RequestBody ChangePasswordRequest request, HttpServletResponse response) {
        UUID userId = currentUserProvider.currentUserId();
        changePasswordUseCase.change(request.toCommand(userId));
        refreshTokenCookie.attach(response, issueRefreshTokenUseCase.issue(userId));
    }
}

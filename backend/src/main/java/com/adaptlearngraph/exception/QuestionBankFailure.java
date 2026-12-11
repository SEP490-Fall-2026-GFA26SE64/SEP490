package com.adaptlearngraph.exception;

/** Transport-safe failure contract shared by question-bank application boundaries. */
public class QuestionBankFailure extends RuntimeException {
    private final int status;

    public QuestionBankFailure(int status, String message) {
        super(message);
        this.status = status;
    }

    public int status() {
        return status;
    }
}

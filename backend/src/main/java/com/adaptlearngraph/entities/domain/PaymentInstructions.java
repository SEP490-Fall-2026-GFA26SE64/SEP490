package com.adaptlearngraph.entities.domain;

/** Bank-transfer details returned by payOS for one payment link; shown to the payer in the application's own checkout. */
public record PaymentInstructions(String qrCode, String bankBin, String accountNumber, String accountName,
                                  String transferDescription) {
    public PaymentInstructions {
        if (qrCode == null || qrCode.isBlank() || qrCode.length() > 1024
                || bankBin == null || !bankBin.matches("[0-9]{6}")
                || accountNumber == null || accountNumber.isBlank() || accountNumber.length() > 64
                || accountName == null || accountName.isBlank() || accountName.length() > 255
                || transferDescription == null || transferDescription.isBlank() || transferDescription.length() > 255) {
            throw new IllegalArgumentException("Incomplete payment instructions.");
        }
    }

    /** Values persisted together; any missing value means the order has no in-app instructions. */
    public static PaymentInstructions ofNullable(String qrCode, String bankBin, String accountNumber, String accountName,
                                                 String transferDescription) {
        try {
            return new PaymentInstructions(qrCode, bankBin, accountNumber, accountName, transferDescription);
        } catch (IllegalArgumentException incomplete) {
            return null;
        }
    }
}

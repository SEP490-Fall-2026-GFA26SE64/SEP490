package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.InitialPathwayPorts;

/** HTTP command result without exposing the persistence receipt to controllers. */
public record RequirementPathwayHttpReceipt(int status, String responseJson) {
    static RequirementPathwayHttpReceipt from(InitialPathwayPorts.Receipt receipt) {
        return new RequirementPathwayHttpReceipt(receipt.status(), receipt.responseJson());
    }
}

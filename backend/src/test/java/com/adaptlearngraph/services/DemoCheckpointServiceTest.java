package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.DemoCheckpointStore;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class DemoCheckpointServiceTest {
    final DemoCheckpointStore store = mock(DemoCheckpointStore.class);
    final BrightpathDemoMembers members = mock(BrightpathDemoMembers.class);
    final DemoCheckpointService service = new DemoCheckpointService(store, members);

    @Test void authorizesAndChecksCheckpointBeforeSeeding() {
        when(store.state()).thenReturn("NOT_CAPTURED");
        when(members.seed()).thenReturn(6);
        assertThat(service.seedMembers("token")).containsEntry("created", 6)
                .containsEntry("provenance", "BRIGHTPATH_SECTION_3_FIXTURE");
        var order = inOrder(store, members);
        order.verify(store).authorizeFixture("token");
        order.verify(store).state();
        order.verify(members).seed();
        verifyNoMoreInteractions(store, members);
    }

    @Test void invalidTokenNeverReadsStateOrSeedsMembers() {
        doThrow(new SecurityException("denied")).when(store).authorizeFixture("bad");
        assertThatThrownBy(() -> service.seedMembers("bad")).isInstanceOf(SecurityException.class);
        verify(store).authorizeFixture("bad");
        verifyNoMoreInteractions(store);
        verifyNoInteractions(members);
    }

    @Test void capturedCheckpointNeverSeedsMembers() {
        when(store.state()).thenReturn("READY");
        assertThatThrownBy(() -> service.seedMembers("token")).hasMessage("Preserve captured checkpoint");
        verifyNoInteractions(members);
    }

    @Test void captureForwardsTokenAndPropagatesStoreGuard() {
        service.capture("token");
        verify(store).capture("token");
        doThrow(new IllegalStateException("Checkpoint already captured")).when(store).capture("again");
        assertThatThrownBy(() -> service.capture("again")).hasMessage("Checkpoint already captured");
        verifyNoInteractions(members);
    }

    @Test void baselineAndStatusRetainExactArgumentsAndProjection() {
        UUID attempt = UUID.randomUUID();
        service.captureBaseline("token", attempt);
        verify(store).captureBaseline("token", attempt);
        when(store.checkpoint()).thenReturn("checkpoint-id");
        when(store.state()).thenReturn("READY");
        assertThat(service.status()).containsExactlyInAnyOrderEntriesOf(
                java.util.Map.of("checkpoint", "checkpoint-id", "state", "READY"));
        verifyNoInteractions(members);
    }
}

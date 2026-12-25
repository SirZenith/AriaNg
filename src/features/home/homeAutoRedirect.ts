let initialConnectionHandled = false;

export function hasHandledInitialConnection(): boolean {
    return initialConnectionHandled;
}

export function markInitialConnectionHandled(): void {
    initialConnectionHandled = true;
}

export function resetInitialConnectionCheck(): void {
    initialConnectionHandled = false;
}

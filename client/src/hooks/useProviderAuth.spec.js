import { renderHook, waitFor } from "@testing-library/react";

import { useProviderAuth } from "@/hooks/useProviderAuth";

const musicProvider = (login, isAuthenticated = false) => ({
  isAuthenticated,
  login,
});

describe("useProviderAuth", () => {
  it("is authenticated once the login succeeds", async () => {
    const provider = musicProvider(jest.fn().mockResolvedValue(true));
    const { result } = renderHook(() => useProviderAuth("spotify", provider));

    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it("starts authenticated on a screen reached after a login, instead of showing a wait", async () => {
    // The context's flag is a snapshot from the page load, still false.
    const provider = musicProvider(jest.fn().mockResolvedValue(true), false);
    renderHook(() => useProviderAuth("appleMusic", provider));
    await waitFor(() => expect(provider.login).toHaveBeenCalled());

    const next = renderHook(() => useProviderAuth("appleMusic", provider));

    expect(next.result.current).toBe(true);
  });

  it("forgets a provider whose login fails", async () => {
    const failing = musicProvider(jest.fn().mockResolvedValue(false));
    const first = renderHook(() => useProviderAuth("lost", failing));
    await waitFor(() => expect(failing.login).toHaveBeenCalled());

    const next = renderHook(() => useProviderAuth("lost", failing));

    expect(first.result.current).toBe(false);
    expect(next.result.current).toBe(false);
  });
});

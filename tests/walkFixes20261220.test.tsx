// Fixes from the apple-design pass's device walk (2026-12-20) and fix round
// 0914: system back on a sign-in page with nothing behind it does what
// Tilbake does instead of closing the app, and a chat just made sits on top
// of the Chat list even after you wrote in another chat.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { render, renderHook } from "@testing-library/react-native";
import { useEffect as mockUseEffect } from "react";
import { BackHandler } from "react-native";

import { chats } from "@/fixtures";
import { createChat, resetCreated } from "@/fixtures/created";
import {
  byLastSent,
  resetThreads,
  sendMessage,
  touchChat,
  useThreads,
} from "@/lib/chatThreads";
import { forgetSignInReturn } from "@/lib/signInReturn";
import { markOnboarded, resetSignupProgress } from "@/lib/signupProgress";
import { leaveLogin, useBackToSignInSpot } from "@/lib/useBackToSignInSpot";

let mockCanGoBack = false;
const mockReplace = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    canGoBack: () => mockCanGoBack,
    canDismiss: () => false,
    back: () => mockBack(),
    dismissAll: jest.fn(),
    replace: (h: unknown) => mockReplace(h),
    push: jest.fn(),
  },
  // Runs the focus callback as an effect, as a focused screen would.
  useFocusEffect: (cb: () => void | (() => void)) => {
    mockUseEffect(cb, []);
  },
}));

afterEach(() => {
  mockCanGoBack = false;
  mockReplace.mockClear();
  mockBack.mockClear();
  forgetSignInReturn();
  resetThreads();
  resetCreated();
  resetSignupProgress();
  jest.restoreAllMocks();
});

function SignInPage() {
  useBackToSignInSpot();
  return null;
}

function LoginPage() {
  useBackToSignInSpot({ toAccountMidSignup: true });
  return null;
}

function pressSystemBack(): boolean {
  const spy = jest.mocked(BackHandler.addEventListener);
  const handler = spy.mock.calls.at(-1)?.[1] as () => boolean | null;
  return !!handler?.();
}

describe("system back on Logg inn / Registrer deg", () => {
  it("opens the welcome screen when nothing is behind the page", () => {
    jest.spyOn(BackHandler, "addEventListener");
    render(<SignInPage />);
    expect(pressSystemBack()).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith("/welcome");
  });

  it("leaves an ordinary back to the stack when a page is behind", () => {
    mockCanGoBack = true;
    jest.spyOn(BackHandler, "addEventListener");
    render(<SignInPage />);
    expect(pressSystemBack()).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("goes back to Lag kontoen din from Logg inn during sign-up", () => {
    markOnboarded();
    mockCanGoBack = true;
    jest.spyOn(BackHandler, "addEventListener");
    render(<LoginPage />);
    expect(pressSystemBack()).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith("/register");
    mockReplace.mockClear();
    leaveLogin();
    expect(mockReplace).toHaveBeenCalledWith("/register");
    expect(mockBack).not.toHaveBeenCalled();
  });

  it("keeps an ordinary back from Logg inn outside sign-up", () => {
    mockCanGoBack = true;
    jest.spyOn(BackHandler, "addEventListener");
    render(<LoginPage />);
    expect(pressSystemBack()).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe("a chat just made tops the Chat list", () => {
  it("sits above a chat written in earlier this session", () => {
    const other = chats.find((c) => c.status === "active")!;
    sendMessage(other.id, "Hei");
    const id = createChat({ name: "Testchat", access: "open", memberIds: [] });
    touchChat(id);
    const { result } = renderHook(() => useThreads());
    const order = byLastSent(chats, result.current).map((c) => c.id);
    expect(order[0]).toBe(id);
    expect(order.indexOf(other.id)).toBe(1);
  });
});

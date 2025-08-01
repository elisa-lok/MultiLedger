import { renderHook, act } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { useNavigation } from "../useNavigation";

// Mock useLocation and useNavigate
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: "/" }),
}));

const wrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

describe("useNavigation Hook", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  test("initializes with correct default values", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    expect(result.current.sidebarOpen).toBe(false);
    expect(result.current.currentPageTitle).toBe("仪表板");
    expect(result.current.breadcrumbs).toEqual([{ name: "首页", path: "/" }]);
  });

  test("toggles sidebar state", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    act(() => {
      result.current.toggleSidebar();
    });

    expect(result.current.sidebarOpen).toBe(true);

    act(() => {
      result.current.toggleSidebar();
    });

    expect(result.current.sidebarOpen).toBe(false);
  });

  test("closes sidebar", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    // First open the sidebar
    act(() => {
      result.current.toggleSidebar();
    });

    expect(result.current.sidebarOpen).toBe(true);

    // Then close it
    act(() => {
      result.current.closeSidebar();
    });

    expect(result.current.sidebarOpen).toBe(false);
  });

  test("navigates to specified path", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    act(() => {
      result.current.navigateTo("/accounts");
    });

    expect(mockNavigate).toHaveBeenCalledWith("/accounts", {});
  });

  test("navigates with options", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    act(() => {
      result.current.navigateTo("/accounts", { replace: true });
    });

    expect(mockNavigate).toHaveBeenCalledWith("/accounts", { replace: true });
  });

  test("goes back in history", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    act(() => {
      result.current.goBack();
    });

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  test("checks if path is active", () => {
    const { result } = renderHook(() => useNavigation(), { wrapper });

    expect(result.current.isPathActive("/")).toBe(true);
    expect(result.current.isPathActive("/accounts")).toBe(false);
  });
});

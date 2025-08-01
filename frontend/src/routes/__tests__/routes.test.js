import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import AppRoutes from "../index";

// Mock the page components
jest.mock("../../pages", () => ({
  Dashboard: () => <div data-testid="dashboard">Dashboard Page</div>,
  Accounts: () => <div data-testid="accounts">Accounts Page</div>,
  Transactions: () => <div data-testid="transactions">Transactions Page</div>,
  Statistics: () => <div data-testid="statistics">Statistics Page</div>,
  QuickActions: () => <div data-testid="quick-actions">Quick Actions Page</div>,
  NotFound: () => <div data-testid="not-found">404 Not Found</div>,
}));

const renderWithRouter = (initialEntries = ["/"]) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppRoutes isAuthenticated={true} />
    </MemoryRouter>
  );
};

describe("App Routes", () => {
  test("renders dashboard on root path", () => {
    renderWithRouter(["/"]);
    expect(screen.getByTestId("dashboard")).toBeInTheDocument();
  });

  test("renders accounts page on /accounts path", () => {
    renderWithRouter(["/accounts"]);
    expect(screen.getByTestId("accounts")).toBeInTheDocument();
  });

  test("renders transactions page on /transactions path", () => {
    renderWithRouter(["/transactions"]);
    expect(screen.getByTestId("transactions")).toBeInTheDocument();
  });

  test("renders statistics page on /statistics path", () => {
    renderWithRouter(["/statistics"]);
    expect(screen.getByTestId("statistics")).toBeInTheDocument();
  });

  test("renders quick actions page on /quick-actions path", () => {
    renderWithRouter(["/quick-actions"]);
    expect(screen.getByTestId("quick-actions")).toBeInTheDocument();
  });

  test("renders 404 page for unknown routes", () => {
    renderWithRouter(["/unknown-route"]);
    expect(screen.getByTestId("not-found")).toBeInTheDocument();
  });

  test("redirects /transfers to accounts with transfer action", () => {
    renderWithRouter(["/transfers"]);
    // Should redirect to accounts page
    expect(screen.getByTestId("accounts")).toBeInTheDocument();
  });

  test("redirects /trends to statistics with trends view", () => {
    renderWithRouter(["/trends"]);
    // Should redirect to statistics page
    expect(screen.getByTestId("statistics")).toBeInTheDocument();
  });
});

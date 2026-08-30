import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./App.tsx";
import Library from "./routes/Library.tsx";
import Reader from "./routes/Reader.tsx";
import SearchPage from "./routes/SearchPage.tsx";
import "./index.css";

// O corpus é imutável em tempo de execução: nunca revalida sozinho.
const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 1 },
  },
});

const stored = localStorage.getItem("bib-theme");
document.documentElement.dataset.theme =
  stored ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Routes>
          <Route element={<App />}>
            <Route path="/" element={<Library />} />
            <Route path="/busca" element={<SearchPage />} />
          </Route>
          <Route path="/ler/:slug" element={<Reader />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);

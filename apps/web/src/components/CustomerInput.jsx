import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client.js";
import { Input } from "./ui.jsx";

// Customer list for pickers. One request, shared by every form through the query cache.
export function useCustomers() {
  return useQuery({
    queryKey: ["customers", "picker"],
    queryFn: () => api.list("/customers?limit=100"),
    staleTime: 60_000,
    select: (res) => res.data,
  });
}

// Accepts either the customer id or the name, because people type names ("Riya"),
// and the API only knows ids. Returns the id when the text matches a customer.
export function resolveCustomerId(text, customers = []) {
  const t = text.trim().toLowerCase();
  const hit = customers.find((c) => c.customerId.toLowerCase() === t || c.name.toLowerCase() === t);
  return hit ? hit.customerId : text.trim();
}

// Free-text input with suggestions: typing part of a name or id lists matching customers.
export function CustomerInput({ value, onChange, customers, ...props }) {
  return (
    <>
      <Input
        list="customer-options"
        value={value}
        onChange={onChange}
        placeholder="name or id, e.g. C-1001"
        autoComplete="off"
        {...props}
      />
      <datalist id="customer-options">
        {customers?.map((c) => (
          <option key={c.customerId} value={c.customerId}>
            {c.name}
          </option>
        ))}
      </datalist>
    </>
  );
}

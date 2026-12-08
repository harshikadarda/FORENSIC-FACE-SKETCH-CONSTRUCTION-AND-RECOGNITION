import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Workspace from "../../pages/Workspace";

const mockQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const mockUser = {
  id: "1",
  email: "investigator@forensics.gov",
  firstName: "John",
  lastName: "Doe",
  profileImageUrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

mockQueryClient.setQueryData(["/api/auth/user"], mockUser);

export default function WorkspaceExample() {
  return (
    <QueryClientProvider client={mockQueryClient}>
      <Workspace />
    </QueryClientProvider>
  );
}

import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Users from "@/pages/Users";
import Courses from "@/pages/Courses";
import Educators from "@/pages/Educators";
import Tests from "@/pages/Tests";
import Finance from "@/pages/Finance";
import Tenants from "@/pages/Tenants";
import Analytics from "@/pages/Analytics";
import AiControl from "@/pages/AiControl";
import Security from "@/pages/Security";
import Automation from "@/pages/Automation";
import Notifications from "@/pages/Notifications";
import Settings from "@/pages/Settings";
import AppCustomizer from "@/pages/AppCustomizer";
import WebsiteCustomizer from "@/pages/WebsiteCustomizer";
import PaymentGateways from "@/pages/PaymentGateways";
import Payouts from "@/pages/Payouts";
import PayoutRequests from "@/pages/PayoutRequests";
import Reels from "@/pages/Reels";
import Certificates from "@/pages/Certificates";
import Feedback from "@/pages/Feedback";
import Doubts from "@/pages/Doubts";
import LiveSessions from "@/pages/LiveSessions";
import LiveBroadcast from "@/pages/LiveBroadcast";
import Recordings from "@/pages/Recordings";
import QBank from "@/pages/QBank";
import LiveUsers from "@/pages/LiveUsers";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 0,
      refetchOnWindowFocus: true,
    },
  },
});

function ProtectedRouter() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/live/:sessionId" component={LiveBroadcast} />
      <Route>
        <Layout>
      <Switch>
        <Route path="/login"><Redirect to="/" /></Route>
        <Route path="/" component={Dashboard} />
        <Route path="/users" component={Users} />
        <Route path="/courses" component={Courses} />
        <Route path="/educators" component={Educators} />
        <Route path="/tests" component={Tests} />
        <Route path="/finance" component={Finance} />
        <Route path="/tenants" component={Tenants} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/ai-control" component={AiControl} />
        <Route path="/security" component={Security} />
        <Route path="/automation" component={Automation} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/settings" component={Settings} />
        <Route path="/app-customizer" component={AppCustomizer} />
        <Route path="/website-customizer" component={WebsiteCustomizer} />
        <Route path="/payment-gateways" component={PaymentGateways} />
        <Route path="/payouts" component={Payouts} />
        <Route path="/payout-requests" component={PayoutRequests} />
        <Route path="/reels" component={Reels} />
        <Route path="/certificates" component={Certificates} />
        <Route path="/feedback" component={Feedback} />
        <Route path="/doubts" component={Doubts} />
        <Route path="/live-sessions" component={LiveSessions} />
        <Route path="/recordings" component={Recordings} />
        <Route path="/qbank" component={QBank} />
        <Route path="/live-users" component={LiveUsers} />
      </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <ProtectedRouter />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

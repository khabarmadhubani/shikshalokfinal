import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { FeaturesProvider, useFeatures } from "@/context/FeaturesContext";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import { Loader2 } from "lucide-react";
import Dashboard from "@/pages/Dashboard";
import MyCourses from "@/pages/MyCourses";
import CourseLessons from "@/pages/CourseLessons";
import Students from "@/pages/Students";
import Earnings from "@/pages/Earnings";
import EarningsOverview from "@/pages/EarningsOverview";
import Profile from "@/pages/Profile";
import Reels from "@/pages/Reels";
import Certificates from "@/pages/Certificates";
import Feedback from "@/pages/Feedback";
import Doubts from "@/pages/Doubts";
import LiveSessions from "@/pages/LiveSessions";
import LiveBroadcast from "@/pages/LiveBroadcast";
import QBank from "@/pages/QBank";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: true },
  },
});

function ProtectedRouter() {
  const { user } = useAuth();
  const { loading } = useFeatures();

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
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
            <Route path="/courses" component={MyCourses} />
            <Route path="/courses/:id/lessons" component={CourseLessons} />
            <Route path="/students" component={Students} />
            <Route path="/earnings" component={Earnings} />
            <Route path="/my-earnings" component={EarningsOverview} />
            <Route path="/profile" component={Profile} />
            <Route path="/reels" component={Reels} />
            <Route path="/certificates" component={Certificates} />
            <Route path="/feedback" component={Feedback} />
            <Route path="/doubts" component={Doubts} />
            <Route path="/live-sessions" component={LiveSessions} />
            <Route path="/qbank" component={QBank} />
            <Route><Redirect to="/" /></Route>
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
          <FeaturesProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <ProtectedRouter />
            </WouterRouter>
          </FeaturesProvider>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

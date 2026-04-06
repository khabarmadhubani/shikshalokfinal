import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { ThemeProvider } from "@/components/ThemeProvider";

import Home from "@/pages/Home";
import Courses from "@/pages/Courses";
import CourseDetail from "@/pages/CourseDetail";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import LearnPage from "@/pages/LearnPage";
import TestPage from "@/pages/TestPage";
import ProfilePage from "@/pages/Profile";
import EducatorProfile from "@/pages/EducatorProfile";
import LiveRoom from "@/pages/LiveRoom";
import Recordings from "@/pages/Recordings";
import QBankPage from "@/pages/QBankPage";
import CheckoutPage from "@/pages/CheckoutPage";
import EducatorAuth from "@/pages/EducatorAuth";
import CustomPage from "@/pages/CustomPage";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/live/:sessionId" component={LiveRoom} />
      <Route path="/" component={Home} />
      <Route path="/courses" component={Courses} />
      <Route path="/courses/:id" component={CourseDetail} />
      <Route path="/courses/:id/checkout" component={CheckoutPage} />
      <Route path="/courses/:id/learn" component={LearnPage} />
      <Route path="/tests/:id" component={TestPage} />
      <Route path="/auth" component={Auth} />
      <Route path="/educator-auth" component={EducatorAuth} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/educators/:id" component={EducatorProfile} />
      <Route path="/recordings" component={Recordings} />
      <Route path="/qbank" component={QBankPage} />
      <Route path="/p/:slug" component={CustomPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="shikshaalok-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;

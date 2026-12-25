import { Route, Switch } from "wouter";
import FocusPage from "./pages/FocusPage";

export default function App() {
  return (
    <Switch>
      <Route path="/" component={FocusPage} />
    </Switch>
  );
}

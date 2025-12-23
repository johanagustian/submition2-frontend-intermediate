import RegisterPage from "../pages/auth/register/register-page";
import LoginPage from "../pages/auth/login/login-page";
import HomePage from "../pages/home/home-page";
import NewPage from "../pages/new/new-page";
import BookmarkPage from "../pages/bookmark/bookmark-page";
import StoryDetailPage from "../pages/detail/detail-page";

import {
  checkAuthenticatedRoute,
  checkUnauthenticatedRouteOnly,
} from "../utils/auth";

export const routes = {
  "/login": () => checkUnauthenticatedRouteOnly(new LoginPage()),
  "/register": () => checkUnauthenticatedRouteOnly(new RegisterPage()),

  "/": () => checkAuthenticatedRoute(new HomePage()),
  "/new": () => checkAuthenticatedRoute(new NewPage()),
  "/bookmark": () => checkAuthenticatedRoute(new BookmarkPage()),

  "/stories/:id": () => checkAuthenticatedRoute(new StoryDetailPage()),
  "/detail/:id": () => checkAuthenticatedRoute(new StoryDetailPage()),
};

export default routes;

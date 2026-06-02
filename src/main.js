import './assets/main.css';
import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import 'notyf/notyf.min.css';

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';

import App from './App.vue';
import ErrorPage from './pages/ErrorPage.vue';
import HomePage from './pages/HomePage.vue';
import LoginPage from './pages/LoginPage.vue';
import RegisterPage from './pages/RegisterPage.vue';
import AdminDashboard from './pages/AdminDashboard.vue';
import NewsFeedPage from './pages/NewsFeedPage.vue';
import PostDetailPage from './pages/PostDetailPage.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: HomePage
    },
    {
      path: '/login',
      name: 'Login',
      component: LoginPage
    },
    {
      path: '/register',
      name: 'Register',
      component: RegisterPage
    },
    {
      path: '/admin',
      name: 'AdminDashboard',
      component: AdminDashboard
    },
    {
      path: '/user',
      name: 'NewsFeed',
      component: NewsFeedPage
    },
    {
      path: '/posts/:id',
      name: 'PostDetail',
      component: PostDetailPage
    },
    {
      path: '/:catchAll(.*)',
      name: 'NotFound',
      component: ErrorPage
    }
  ]
});

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
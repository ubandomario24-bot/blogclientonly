<script setup>
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import { useGlobalStore } from '../stores/global.js';

const router = useRouter();
const store = useGlobalStore();
const { user } = storeToRefs(store);

function handleLogout() {
  localStorage.removeItem('token');
  store.$patch({ user: { email: null } });
  router.push({ name: 'Login' });
}
</script>

<template>
  <nav class="navbar navbar-expand-lg navbar-light bg-light shadow-sm">
    <div class="container">
      <router-link :to="{ name: 'Home' }" class="navbar-brand">Blog Site</router-link>

      <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
        data-bs-target="#navbarNavAltMarkup" aria-controls="navbarNavAltMarkup"
        aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="navbarNavAltMarkup">
        <div class="navbar-nav ms-auto">

          <router-link :to="{ name: 'Home' }" class="nav-link">Home</router-link>

          <!-- Logged in -->
          <router-link :to="{ name: 'NewsFeed' }" class="nav-link" v-if="user.email">NewsFeed</router-link>
          <router-link :to="{ name: 'AdminDashboard' }" class="nav-link" v-if="user.email && user.isAdmin">Admin</router-link>
          
          <button class="btn btn-link nav-link" v-if="user.email" @click="handleLogout">Logout</button>
          

          <!-- Logged out -->
          <router-link :to="{ name: 'Register' }" class="nav-link" v-if="!user.email">Register</router-link>
          <router-link :to="{ name: 'Login' }" class="nav-link" v-if="!user.email">Login</router-link>

        </div>
      </div>
    </div>
  </nav>
</template>
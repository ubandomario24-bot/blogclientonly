<script setup>
import NavbarComponent from './components/NavbarComponent.vue';
import { useGlobalStore } from './stores/global.js';
import { onBeforeMount } from 'vue';

const globalStore = useGlobalStore();

onBeforeMount(async () => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      await globalStore.getUserDetails(token);
    } catch (error) {
      globalStore.clearUser();
    }
  }
});
</script>

<template>
  <NavbarComponent />
  <router-view />
</template>
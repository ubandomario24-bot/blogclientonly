import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '../api';

export const useGlobalStore = defineStore('global', () => {

  const user = ref({
    token: localStorage.getItem('token'),
    email: null,
    isAdmin: null
  });

  async function getUserDetails(token) {
    if (!token) {
      user.value.token = null;
      user.value.email = null;
      user.value.isAdmin = null;
      return;
    }

    const { data } = await api.get('/users/details', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const u = data.result ?? data.user ?? data;

    user.value.token = token;
    user.value.email = u.email;
    user.value.isAdmin = u.isAdmin;
  }

  function clearUser() {
    user.value.token = null;
    user.value.email = null;
    user.value.isAdmin = null;
    localStorage.removeItem('token');
  }

  return {
    user,
    getUserDetails,
    clearUser
  };
});
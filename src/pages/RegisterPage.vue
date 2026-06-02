<script setup>
import { watch, ref, onBeforeMount } from 'vue';
import { storeToRefs } from 'pinia';
import { Notyf } from 'notyf';
import { useRouter } from 'vue-router';
import { useGlobalStore } from '../stores/global.js';
import api from '../api.js';

const firstName = ref('');
const lastName = ref('');
const username = ref('');
const mobileNum = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const isEnabled = ref(false);
const isLoading = ref(false);

const notyf = new Notyf();
const router = useRouter();

// FIX 1: Use storeToRefs to preserve reactivity on state,
//         and destructure actions separately.
const store = useGlobalStore();
const { user } = storeToRefs(store);
const { getUserDetails } = store;

// FIX 2: Added { immediate: true } so validation runs on mount
//         (handles browser autofill edge cases).
watch(
  [email, password, confirmPassword, firstName, lastName, username, mobileNum],
  ([emailVal, passVal, confirmPassVal, fNameVal, lNameVal, usernameVal, mobileVal]) => {
    const mobileValid = mobileVal.length === 11 && /^\d+$/.test(mobileVal);
    const passwordValid = passVal.length >= 6;

    isEnabled.value =
      emailVal.trim() !== '' &&
      passwordValid &&
      confirmPassVal.trim() !== '' &&
      fNameVal.trim() !== '' &&
      lNameVal.trim() !== '' &&
      usernameVal.trim() !== '' &&
      mobileValid &&
      passVal === confirmPassVal;
  },
  { immediate: true }
);

async function handleSubmit() {
  if (!isEnabled.value || isLoading.value) return;

  isLoading.value = true;

  try {
    const response = await api.post('/users/register', {
      firstName: firstName.value,
      lastName: lastName.value,
      username: username.value,
      email: email.value,
      mobileNum: mobileNum.value,
      password: password.value,
    });

    if (response.status === 200 || response.status === 201) {
      notyf.success(response.data.message || 'Registration successful!');

      firstName.value = '';
      lastName.value = '';
      username.value = '';
      mobileNum.value = '';
      email.value = '';
      password.value = '';
      confirmPassword.value = '';

      router.push({ path: '/login' });
    } else {
      notyf.error('Registration failed. Please contact admin.');
    }
  } catch (e) {
    const status = e.response?.status;
    const message = e.response?.data?.message;

    if ([400, 401, 404, 409].includes(status)) {
      notyf.error(message ?? 'Registration failed.');
    } else if (status === 500) {
      console.error('Server error on /users/register:', e.response?.data ?? e);
      notyf.error(message ?? 'Server error — this email or username may already be registered.');
    } else {
      console.error(e);
      notyf.error('Registration failed. Please contact admin.');
    }
  } finally {
    isLoading.value = false;
  }
}

// FIX 3: Await getUserDetails before checking user.email
//         so the redirect check runs only after the store is hydrated.
onBeforeMount(async () => {
  const token = localStorage.getItem('token');

  if (token && !user.value.email) {
    try {
      await getUserDetails(token);
    } catch (error) {
      console.error('Failed to load user details', error);
    }
  }

  if (user.value.email) {
    router.replace({ name: 'Home' });
  }
});
</script>

<template>
  <div class="container-fluid">
    <h1 class="my-5 pt-3 text-primary text-center">Register</h1>

    <div class="row d-flex justify-content-center">
      <div class="col-md-5 mx-auto">
        <form @submit.prevent="handleSubmit">

          <div class="mb-3">
            <label for="fName" class="form-label">First Name</label>
            <input
              type="text"
              class="form-control"
              placeholder="Enter your first name"
              id="fName"
              v-model="firstName"
              :disabled="isLoading"
            />
          </div>

          <div class="mb-3">
            <label for="lName" class="form-label">Last Name</label>
            <input
              type="text"
              class="form-control"
              placeholder="Enter your last name"
              id="lName"
              v-model="lastName"
              :disabled="isLoading"
            />
          </div>

          <div class="mb-3">
            <label for="usernameInput" class="form-label">Username</label>
            <input
              type="text"
              class="form-control"
              placeholder="Choose a username"
              id="usernameInput"
              v-model="username"
              :disabled="isLoading"
            />
          </div>

          <div class="mb-3">
            <label for="emailInput" class="form-label">Email</label>
            <input
              type="email"
              class="form-control"
              placeholder="Enter your email"
              id="emailInput"
              v-model="email"
              :disabled="isLoading"
            />
          </div>

          <div class="mb-3">
            <label for="mobile" class="form-label">Mobile Number</label>
            <input
              type="text"
              class="form-control"
              placeholder="Enter your 11-digit mobile number"
              id="mobile"
              v-model="mobileNum"
              maxlength="11"
              :disabled="isLoading"
            />
            <span
              v-if="mobileNum !== '' && (mobileNum.length !== 11 || !/^\d+$/.test(mobileNum))"
              class="text-danger small"
            >
              Must be exactly 11 digits.
            </span>
          </div>

          <div class="mb-3">
            <label for="passwordInput" class="form-label">Password</label>
            <input
              type="password"
              class="form-control"
              placeholder="Enter your password"
              id="passwordInput"
              v-model="password"
              :disabled="isLoading"
            />
            <span v-if="password !== '' && password.length < 6" class="text-danger small">
              Password must be at least 6 characters.
            </span>
          </div>

          <div class="mb-3">
            <label for="cpasswordInput" class="form-label">Confirm Password</label>
            <input
              type="password"
              class="form-control"
              placeholder="Re-enter your password"
              id="cpasswordInput"
              v-model="confirmPassword"
              :disabled="isLoading"
            />
            <span
              v-if="password !== '' && confirmPassword !== '' && password !== confirmPassword"
              class="text-danger small"
            >
              Passwords do not match.
            </span>
          </div>

          <div class="d-grid mt-5">
            <button
              type="submit"
              class="btn btn-primary btn-block"
              :disabled="!isEnabled || isLoading"
            >
              <span v-if="isLoading">
                <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Registering...
              </span>
              <span v-else-if="isEnabled">Register</span>
              <span v-else>Please complete all fields correctly</span>
            </button>
          </div>

          <div class="text-center mt-3">
            <span class="small">Already have an account? </span>
            <router-link to="/login" class="small">Login here</router-link>
          </div>

        </form>
      </div>
    </div>
  </div>
</template>
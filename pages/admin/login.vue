<template>
  <div class="min-h-screen flex items-center justify-center bg-nightlife py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full">
      <!-- Logo/Icon Section -->
      <div class="text-center mb-8">
        <div class="avatar !flex mx-auto h-16 w-16 mb-5">
          <Icon name="i-heroicons-lock-closed" class="h-8 w-8 text-white" />
        </div>
        <div class="eyebrow mb-3">Staff only</div>
        <h1 class="font-display text-4xl sm:text-5xl font-extrabold leading-[1] text-paper mb-3">Admin <span class="text-gradient">login</span></h1>
        <p class="text-paper/55 text-sm">Sign in to access the admin dashboard</p>
        <p v-if="route.query.redirect" class="mt-3 inline-flex items-center gap-1.5 text-xs text-volt bg-volt/10 border border-volt/30 rounded-full px-3 py-1">
          <Icon name="i-heroicons-clock" class="h-3.5 w-3.5" />
          Sign in to continue where you left off
        </p>
      </div>

      <!-- Login Card -->
      <div class="card-poster p-6 sm:p-8">
        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- Username Field -->
          <div>
            <label for="username" class="field-label flex items-center gap-2">
              <Icon name="i-heroicons-user" class="h-4 w-4" />
              Username or email
            </label>
            <UInput
              id="username"
              v-model="form.username"
              type="text"
              placeholder="you@example.com"
              :disabled="loading"
              :class="['w-full', { 'border-wine/60': errors.username }]"
              icon="i-heroicons-user-circle"
              size="lg"
              autocomplete="username"
              required
              @blur="validateField('username')"
              @input="clearError('username')"
            />
            <p v-if="errors.username" class="mt-1.5 text-sm text-wine flex items-center gap-1">
              <Icon name="i-heroicons-exclamation-circle" class="h-4 w-4" />
              {{ errors.username }}
            </p>
          </div>

          <!-- Password Field -->
          <div>
            <label for="password" class="field-label flex items-center gap-2">
              <Icon name="i-heroicons-key" class="h-4 w-4" />
              Password
            </label>
            <div class="relative">
              <UInput
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter your password"
                :disabled="loading"
                :class="['w-full', { 'border-wine/60': errors.password }]"
                icon="i-heroicons-lock-closed"
                size="lg"
                autocomplete="current-password"
                required
                @blur="validateField('password')"
                @input="clearError('password')"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                :disabled="loading"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-white/50 rounded p-1"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
              >
                <Icon :name="showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'" class="h-5 w-5" />
              </button>
            </div>
            <p v-if="errors.password" class="mt-1.5 text-sm text-wine flex items-center gap-1">
              <Icon name="i-heroicons-exclamation-circle" class="h-4 w-4" />
              {{ errors.password }}
            </p>
          </div>

          <!-- Remember Me & Forgot Password -->
          <div class="flex items-center justify-between">
            <label class="flex items-center gap-2 cursor-pointer group">
              <div class="relative inline-flex items-center">
                <input
                  v-model="form.rememberMe"
                  type="checkbox"
                  :disabled="loading"
                  class="sr-only peer"
                />
                <div class="relative w-11 h-6 bg-white/20 rounded-full peer peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-white/50 peer-disabled:opacity-50 peer-disabled:cursor-not-allowed transition-colors duration-200 peer-checked:bg-hot">
                  <div class="absolute top-0.5 left-0.5 bg-white rounded-full h-5 w-5 shadow-md transition-transform duration-200 peer-checked:translate-x-5"></div>
                </div>
              </div>
              <span class="text-sm text-paper/75 group-hover:text-paper transition-colors select-none">Stay signed in 30 days</span>
            </label>
            <button
              type="button"
              @click="showForgotHint = true"
              class="text-sm text-paper/60 hover:text-paper transition-colors focus:outline-none focus:ring-2 focus:ring-hot/50 rounded-full px-2 py-1"
            >
              Forgot password?
            </button>
          </div>
          <p v-if="showForgotHint" class="text-xs text-paper/55 mt-1">
            Contact your administrator to reset your password.
          </p>

          <!-- Error Alert -->
          <Transition
            enter-active-class="transition ease-out duration-300"
            enter-from-class="opacity-0 translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition ease-in duration-200"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-2"
          >
            <div v-if="error" class="p-4 bg-wine/20 border border-wine/40 rounded-xl">
              <div class="flex items-start gap-3">
                <Icon name="i-heroicons-exclamation-triangle" class="h-5 w-5 text-wine flex-shrink-0 mt-0.5" />
                <div class="flex-1">
                  <p class="text-paper text-sm font-medium">Login failed</p>
                  <p class="text-paper/70 text-sm mt-0.5">{{ error }}</p>
                </div>
                <button
                  @click="error = ''"
                  class="text-paper/60 hover:text-paper transition-colors focus:outline-none focus:ring-2 focus:ring-wine/50 rounded p-1"
                  aria-label="Dismiss error"
                >
                  <Icon name="i-heroicons-x-mark" class="h-4 w-4" />
                </button>
              </div>
            </div>
          </Transition>

          <!-- Submit Button -->
          <UButton
            type="submit"
            :loading="loading"
            :disabled="loading || !isFormValid"
            color="primary"
            size="xl"
            class="btn btn-primary w-full !rounded-full"
            :class="{ 'opacity-50 cursor-not-allowed': !isFormValid && !loading }"
          >
            <template v-if="!loading">
              <Icon name="i-heroicons-arrow-right-on-rectangle" class="h-5 w-5 mr-2" />
              Sign in
            </template>
            <template v-else>
              <Icon name="i-heroicons-arrow-path" class="h-5 w-5 mr-2 animate-spin" />
              Signing in...
            </template>
          </UButton>
        </form>

        <!-- Footer Links -->
        <div class="mt-6 pt-6 border-t border-white/10">
          <NuxtLink
            to="/"
            class="nav-chip w-full justify-center"
          >
            <Icon name="i-heroicons-arrow-left" class="h-4 w-4" />
            Back to home
          </NuxtLink>
        </div>
      </div>

      <!-- Security Notice -->
      <div class="mt-6 text-center">
        <p class="text-paper/45 text-xs flex items-center justify-center gap-1.5">
          <Icon name="i-heroicons-shield-check" class="h-3.5 w-3.5" />
          Secure admin access only
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ 
  layout: false,
  middleware: 'guest'
})

const route = useRoute()

const form = reactive({
  username: '',
  password: '',
  rememberMe: false
})

const loading = ref(false)
const error = ref('')
const showPassword = ref(false)
const showForgotHint = ref(false)
const errors = reactive({
  username: '',
  password: ''
})

// Computed property for form validation
const isFormValid = computed(() => {
  return form.username.trim().length > 0 && form.password.trim().length > 0
})

function validateField(field: 'username' | 'password') {
  if (field === 'username') {
    errors.username = form.username.trim().length === 0 ? 'Username is required' : ''
  } else if (field === 'password') {
    errors.password = form.password.length === 0 ? 'Password is required' : ''
  }
}

function clearError(field: 'username' | 'password') {
  errors[field] = ''
  if (error.value) {
    error.value = ''
  }
}

async function handleLogin() {
  // Clear previous errors
  error.value = ''
  validateField('username')
  validateField('password')

  // Check for validation errors
  if (errors.username || errors.password) {
    return
  }

  if (!form.username.trim() || !form.password) {
    error.value = 'Please fill in all fields'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const response = await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        username: form.username.trim(),
        password: form.password,
        rememberMe: form.rememberMe
      }
    })

    if (response.success) {
      useState('admin-user').value = response.user
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      // Only follow redirects back into the admin area.
      await navigateTo(redirect.startsWith('/admin') && !redirect.startsWith('/admin/login') ? redirect : '/admin')
    }
  } catch (err: any) {
    const status = err?.statusCode ?? err?.response?.status
    error.value = err?.data?.statusMessage || err?.data?.message ||
      (status === 429 ? 'Too many attempts. Please wait and try again.' : 'Invalid username or password.')
    form.password = ''
  } finally {
    loading.value = false
  }
}
</script>

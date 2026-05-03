#!/bin/bash

# Patch Android build.gradle to add missing repositories for async-storage
if [ -f "android/build.gradle" ]; then
  echo "Patching android/build.gradle to add repositories..."
  
  # Check if repositories block already has jitpack
  if ! grep -q "jitpack.io" android/build.gradle; then
    # Find the repositories block and add jitpack
    sed -i '/repositories {/a\        maven { url "https://jitpack.io" }' android/build.gradle
  fi
fi

# Also create a local.properties if needed for SDK path
if [ -n "$ANDROID_HOME" ] && [ ! -f "android/local.properties" ]; then
  echo "sdk.dir=$ANDROID_HOME" > android/local.properties
fi

exit 0

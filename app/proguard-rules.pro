# Keep OkHttp & Credential Manager classes safe
-dontwarn okhttp3.**
-dontwarn okio.**

# Keep Razorpay Android Checkout SDK classes safe
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
-dontwarn com.razorpay.**
-keep class com.razorpay.** { *; }
-optimizations !method/inlining/*
-keepclasseswithmembers class * {
    public void onPayment*(...);
}

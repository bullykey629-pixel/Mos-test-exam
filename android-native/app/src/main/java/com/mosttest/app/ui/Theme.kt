package com.mosttest.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BrandNavy = Color(0xFF0F172A)
val BrandBlue = Color(0xFF2563EB)
val BrandEmerald = Color(0xFF10B981)
val BrandRed = Color(0xFFEF4444)
val BrandAmber = Color(0xFFF59E0B)
val SurfaceBg = Color(0xFFF4F6FA)
val SurfaceCard = Color(0xFFFFFFFF)
val TextMuted = Color(0xFF64748B)
val BorderSoft = Color(0xFFE2E8F0)

private val MostTestLightColors = lightColorScheme(
    primary = BrandBlue,
    onPrimary = Color.White,
    secondary = BrandNavy,
    onSecondary = Color.White,
    tertiary = BrandEmerald,
    background = SurfaceBg,
    onBackground = BrandNavy,
    surface = SurfaceCard,
    onSurface = BrandNavy,
    outline = BorderSoft,
    error = BrandRed
)

@Composable
fun MostTestTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MostTestLightColors,
        content = content
    )
}

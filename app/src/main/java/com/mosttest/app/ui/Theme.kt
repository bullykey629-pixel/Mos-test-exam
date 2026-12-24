package com.mosttest.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Exact color tokens mirroring src/index.css and Preview components
val SurfaceBg = Color(0xFFF4F6FA)
val SurfaceCard = Color(0xFFFFFFFF)
val BrandNavy = Color(0xFF0F172A)
val BrandSlate = Color(0xFF1E293B)
val BrandBlue = Color(0xFF2563EB)
val BrandBlueDark = Color(0xFF1D4ED8)
val BrandSky = Color(0xFF60A5FA)
val BrandBlueTint = Color(0xFFEFF6FF)
val BrandEmerald = Color(0xFF059669)
val BrandEmeraldBright = Color(0xFF10B981)
val BrandEmeraldSoft = Color(0xFFECFDF5)
val BrandEmeraldBorder = Color(0xFFA7F3D0)
val BrandAmber = Color(0xFFD97706)
val BrandAmberBright = Color(0xFFF59E0B)
val BrandAmberSoft = Color(0xFFFFFBEB)
val BrandRed = Color(0xFFDC2626)
val BrandRedSoft = Color(0xFFFEF2F2)
val BrandRedBorder = Color(0xFFFECACA)
val TextPrimary = Color(0xFF0F172A)
val TextSecondary = Color(0xFF334155)
val TextMuted = Color(0xFF64748B)
val TextSubtle = Color(0xFF94A3B8)
val BorderSoft = Color(0xFFE2E8F0)
val BorderStrong = Color(0xFFCBD5E1)

val StateMonogramColors = listOf(
    Color(0xFF0F172A),
    Color(0xFF1E3A8A),
    Color(0xFF065F46),
    Color(0xFF1E293B),
    Color(0xFF1D4ED8),
    Color(0xFF0F766E)
)

private val MostTestLightColors = lightColorScheme(
    primary = BrandBlue,
    onPrimary = Color.White,
    primaryContainer = BrandBlueTint,
    onPrimaryContainer = BrandBlueDark,
    secondary = BrandNavy,
    onSecondary = Color.White,
    tertiary = BrandEmerald,
    onTertiary = Color.White,
    background = SurfaceBg,
    onBackground = TextPrimary,
    surface = SurfaceCard,
    onSurface = TextPrimary,
    surfaceVariant = Color(0xFFF8FAFC),
    onSurfaceVariant = TextMuted,
    outline = BorderSoft,
    error = BrandRed,
    onError = Color.White
)

@Composable
fun MostTestTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MostTestLightColors,
        content = content
    )
}

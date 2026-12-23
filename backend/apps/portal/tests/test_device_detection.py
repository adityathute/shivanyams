from django.test import SimpleTestCase

from apps.portal.activity_tracking import browser_name, device_type, operating_system


class DeviceDetectionTests(SimpleTestCase):
    def test_os_markers(self):
        for ua, expected in (
            ("Windows Phone 10.0; Android 6.0", "Windows Phone"),
            ("iPhone; CPU iPhone OS 18_0 like Mac OS X", "iOS"),
            ("iPad; CPU OS 18_0 like Mac OS X", "iOS"),
            ("Linux; Android 14", "Android"),
            ("Linux; Android; Silk/120.0", "Fire OS"),
            ("Linux; HarmonyOS", "HarmonyOS"),
            ("X11; CrOS x86_64", "ChromeOS"),
            ("Windows NT 10.0", "Windows"),
            ("Macintosh; Intel Mac OS X", "macOS"),
            ("X11; Linux x86_64", "Linux"),
            ("SMART-TV; Linux; Tizen", "Tizen"),
            ("Linux; Web0S", "webOS"),
            ("BB10", "BlackBerry"),
            ("KaiOS/3.0", "KaiOS"),
            ("SymbianOS", "Symbian"),
            ("PlayStation 5", "PlayStation"),
            ("Xbox; Windows NT", "Xbox"),
            ("Nintendo Switch", "Nintendo"),
            ("X11; FreeBSD", "FreeBSD"),
            ("X11; OpenBSD", "OpenBSD"),
            ("X11; NetBSD", "NetBSD"),
            ("X11; SunOS", "Solaris"),
            ("", "Unknown"),
            (None, "Unknown"),
        ):
            with self.subTest(ua=ua):
                self.assertEqual(operating_system(ua), expected)

    def test_device_markers_and_fallback(self):
        for ua, reported, expected in (
            ("Android 14; Mobile", "desktop", "mobile"),
            ("Android 14; Tablet", "mobile", "tablet"),
            ("Android 14", "unknown", "tablet"),
            ("Android 14", "mobile", "mobile"),
            ("iPhone", "unknown", "mobile"),
            ("iPad", "unknown", "tablet"),
            ("Windows Phone", "unknown", "mobile"),
            ("Windows NT 10.0", "unknown", "desktop"),
            ("X11; CrOS x86_64", "unknown", "desktop"),
            ("Macintosh; Intel Mac OS X", "tablet", "tablet"),
            ("SMART-TV; Linux; Tizen", "desktop", "unknown"),
            ("Android TV; AFT", "mobile", "unknown"),
            ("PlayStation 5", "desktop", "unknown"),
            ("", "unknown", "unknown"),
            ("", "mobile", "mobile"),
        ):
            with self.subTest(ua=ua, reported=reported):
                self.assertEqual(device_type(ua, reported), expected)

    def test_browser_precedence(self):
        for ua, expected in (
            ("Chrome/120 Safari/537 Edg/120", "Edge"),
            ("Chrome/120 SamsungBrowser/24", "Samsung Internet"),
            ("Chrome/120 OPR/106", "Opera"),
            ("Chrome/120 Silk/120", "Amazon Silk"),
            ("Chrome/120 HuaweiBrowser/14", "Huawei Browser"),
            ("Chrome/120 MiuiBrowser/17", "Mi Browser"),
            ("Chrome/120 MQQBrowser/14", "QQ Browser"),
            ("Chrome/120 Puffin/10", "Puffin"),
            ("Android; wv) Version/4.0 Chrome/120", "Android WebView"),
            ("iPhone AppleWebKit/605", "iOS WebView"),
            ("iPhone AppleWebKit/605 CriOS/120 Safari/604", "Chrome"),
            ("iPhone FxiOS/120 Safari/604", "Firefox"),
            ("Macintosh Version/17 Safari/605", "Safari"),
            ("Chrome/120 FBAV/450", "Facebook in-app"),
            ("Chrome/120 Instagram", "Instagram in-app"),
            ("", "Unknown"),
        ):
            with self.subTest(ua=ua):
                self.assertEqual(browser_name(ua), expected)

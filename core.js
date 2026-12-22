// ---- Brand colors (used for the gradient pill buttons) ----
        // ---- Page/tab title helper ----
        const STITCH_DEFAULT_TITLE = (typeof document !== 'undefined' && document.title) || 'Stittch | Student Community';
        const STITCH_PAGE_TITLES = {
          termsOfService: 'Terms of Service',
          privacyPolicy: 'Privacy Policy',
          helpCenter: 'Help Center',
          contactUs: 'Contact Us',
          reportIssue: 'Report an Issue'
        };
        function setStitchPageTitle(title){
          if (typeof document !== 'undefined') document.title = title ? (title + ' · Stittch') : STITCH_DEFAULT_TITLE;
        }
        function resetStitchPageTitle(){
          if (typeof document !== 'undefined') document.title = STITCH_DEFAULT_TITLE;
        }
        const NAVY = '#1e90ff'; 
        const ROYAL = '#4169e1'; 
        const STITCH_LOGO_ICON = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjMxIDc2IDY1OCA1MTYiIHdpZHRoPSI2NTgiIGhlaWdodD0iNTE2Ij48ZGVmcz48cGF0aCBpZD0iYmNvbG9yIiBkPSJNMTMwIDI5NSBIMjA1IEMyNTIgMjk1IDI3OCAyNjggMjc4IDIyMiBWMTkwIEE4MiA4MiAwIDAgMSA0NDIgMTkwIFYyMDggQzQ0MiAzMDAgNDA0IDM2OCAzNjAgNDA1IEMzMTggNDQwIDI2MiA0NjAgMjA4IDQ2MCBIMTMwIEE4Mi41IDgyLjUgMCAwIDEgMTMwIDI5NSBaIi8+PGNsaXBQYXRoIGlkPSJjY29sb3IiPjx1c2UgaHJlZj0iI2Jjb2xvciIvPjwvY2xpcFBhdGg+PC9kZWZzPgo8Y2lyY2xlIGN4PSIxMjciIGN5PSIxNzIiIHI9Ijk2IiBmaWxsPSIjYThkMWZmIi8+PHVzZSBocmVmPSIjYmNvbG9yIiBmaWxsPSIjYThkMWZmIi8+CjxjaXJjbGUgY3g9IjU5MyIgY3k9IjE3MiIgcj0iOTYiIGZpbGw9IiM1ZmFmZmYiLz48dXNlIGhyZWY9IiNiY29sb3IiIGZpbGw9IiM1ZmFmZmYiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDcyMCAwKSBzY2FsZSgtMSAxKSIvPgo8ZyBjbGlwLXBhdGg9InVybCgjY2NvbG9yKSI+PHVzZSBocmVmPSIjYmNvbG9yIiBmaWxsPSIjMWU5MGZmIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg3MjAgMCkgc2NhbGUoLTEgMSkiLz48L2c+CjxjaXJjbGUgY3g9IjM2MCIgY3k9IjUzNyIgcj0iNTUiIGZpbGw9IiMxZTkwZmYiLz48L3N2Zz4K';
        const STITCH_WORDMARK_GRADIENT = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgLTk3IDE1OTkgNDc3IiB3aWR0aD0iMTU5OSIgaGVpZ2h0PSI0NzciPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0xNy42MzMgLTQyLjIyOSkgc2NhbGUoMC41Njg4MCkiPjxkZWZzPjxwYXRoIGlkPSJiY29sb3IiIGQ9Ik0xMzAgMjk1IEgyMDUgQzI1MiAyOTUgMjc4IDI2OCAyNzggMjIyIFYxOTAgQTgyIDgyIDAgMCAxIDQ0MiAxOTAgVjIwOCBDNDQyIDMwMCA0MDQgMzY4IDM2MCA0MDUgQzMxOCA0NDAgMjYyIDQ2MCAyMDggNDYwIEgxMzAgQTgyLjUgODIuNSAwIDAgMSAxMzAgMjk1IFoiLz48Y2xpcFBhdGggaWQ9ImNjb2xvciI+PHVzZSBocmVmPSIjYmNvbG9yIi8+PC9jbGlwUGF0aD48L2RlZnM+CjxjaXJjbGUgY3g9IjEyNyIgY3k9IjE3MiIgcj0iOTYiIGZpbGw9IiNhOGQxZmYiLz48dXNlIGhyZWY9IiNiY29sb3IiIGZpbGw9IiNhOGQxZmYiLz4KPGNpcmNsZSBjeD0iNTkzIiBjeT0iMTcyIiByPSI5NiIgZmlsbD0iIzVmYWZmZiIvPjx1c2UgaHJlZj0iI2Jjb2xvciIgZmlsbD0iIzVmYWZmZiIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNzIwIDApIHNjYWxlKC0xIDEpIi8+CjxnIGNsaXAtcGF0aD0idXJsKCNjY29sb3IpIj48dXNlIGhyZWY9IiNiY29sb3IiIGZpbGw9IiMxZTkwZmYiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDcyMCAwKSBzY2FsZSgtMSAxKSIvPjwvZz4KPGNpcmNsZSBjeD0iMzYwIiBjeT0iNTM3IiByPSI1NSIgZmlsbD0iIzFlOTBmZiIvPjwvZz48cGF0aCBmaWxsPSIjMWU5MGZmIiBkPSJNMTE4Ni44MiAyOTQuNjUgQzExODUuOTQgMjk0LjE5IDExODMuNDMgMjkzLjcxIDExODAuNDIgMjkzLjQzIEMxMTc2Ljc0IDI5My4wOSAxMTcwLjI2IDI5MS45NiAxMTY4LjQyIDI5MS4zMyBDMTE2Ny41OSAyOTEuMDUgMTE2Ni4yMCAyOTAuNzEgMTE2NS4zMyAyOTAuNTcgQzExNjQuNDYgMjkwLjQzIDExNjMuMTEgMjkwLjA2IDExNjIuMzMgMjg5Ljc0IEMxMTYxLjU1IDI4OS40MyAxMTYwLjM5IDI4OS4wMSAxMTU5Ljc1IDI4OC44MiBDMTE1Ny45MiAyODguMjYgMTE1Mi43NCAyODYuMjMgMTE1MS4wOCAyODUuNDIgQzExNTAuMjYgMjg1LjAyIDExNDguNjUgMjg0LjI0IDExNDcuNTAgMjgzLjcxIEMxMTMyLjk3IDI3Ni44NyAxMTE4LjUzIDI2NS4wMiAxMTA4Ljg1IDI1Mi4wMCBDMTEwNS40MCAyNDcuMzYgMTEwNC4xMCAyNDUuMzIgMTEwMC43MSAyMzkuMjUgQzEwOTkuMDIgMjM2LjI0IDEwOTYuMDggMjMwLjA0IDEwOTUuMjYgMjI3Ljc1IEMxMDk0Ljk2IDIyNi45MiAxMDk0LjYwIDIyNi4wMiAxMDk0LjQ2IDIyNS43NSBDMTA5NC4xNCAyMjUuMTMgMTA5Mi43OCAyMjAuOTAgMTA5Mi40OSAyMTkuNjcgQzEwOTIuMzggMjE5LjE2IDEwOTIuMDQgMjE4LjExIDEwOTEuNzQgMjE3LjMzIEMxMDkxLjQzIDIxNi41MSAxMDkxLjA5IDIxNS4xOCAxMDkwLjk0IDIxNC4xNyBDMTA5MC44MCAyMTMuMjAgMTA5MC40NSAyMTEuNjggMTA5MC4xOCAyMTAuNzggQzEwODkuOTAgMjA5Ljg4IDEwODkuNjAgMjA4LjUwIDEwODkuNTAgMjA3LjcwIEMxMDg5LjQwIDIwNi45MCAxMDg5LjE0IDIwNC43NSAxMDg4LjkxIDIwMi45MiBDMTA4Ny44NSAxOTQuMjIgMTA4Ny44NyAxODUuNzQgMTA4OS4wMCAxNzYuNTYgQzEwODkuNjEgMTcxLjU5IDEwODkuODAgMTcwLjQ0IDEwOTAuMjMgMTY5LjA4IEMxMDkwLjQ2IDE2OC4zNSAxMDkwLjc3IDE2Ny4wMCAxMDkwLjkxIDE2Ni4wOCBDMTA5MS4wNiAxNjUuMTcgMTA5MS40MyAxNjMuNjcgMTA5MS43NCAxNjIuNzUgQzEwOTIuMDYgMTYxLjgzIDEwOTIuNTUgMTYwLjI2IDEwOTIuODMgMTU5LjI2IEMxMDkzLjQwIDE1Ny4yNSAxMDk1LjE4IDE1Mi40NiAxMDk2LjA4IDE1MC41MCBDMTA5Ni4zOSAxNDkuODEgMTA5Ny4xOSAxNDguMDkgMTA5Ny44NCAxNDYuNjcgQzEwOTkuMjEgMTQzLjY5IDEwOTkuNTAgMTQzLjEzIDExMDEuNzggMTM5LjE3IEMxMTEzLjU4IDExOC42NSAxMTMzLjgyIDEwMS4xOCAxMTU0LjU4IDkzLjYwIEMxMTU1LjUwIDkzLjI2IDExNTYuODYgOTIuNzMgMTE1Ny42MSA5Mi40MiBDMTE1OC4zNSA5Mi4xMCAxMTU5LjY2IDkxLjY2IDExNjAuNTIgOTEuNDQgQzExNjEuMzggOTEuMjEgMTE2Mi40NSA5MC44NyAxMTYyLjkwIDkwLjY4IEMxMTYzLjc0IDkwLjMxIDExNjkuNjEgODguODMgMTE3MS41MCA4OC41MCBDMTE3Mi4xMCA4OC4zOSAxMTczLjMwIDg4LjEzIDExNzQuMTcgODcuOTEgQzExNzYuMTAgODcuNDMgMTE3Ni4zOCA4Ny4zOSAxMTgwLjc0IDg3LjA4IEMxMTgyLjY2IDg2Ljk0IDExODUuMjQgODYuNjYgMTE4Ni40OSA4Ni40NiBDMTE4OS44MSA4NS45MSAxMTk4LjU3IDg1LjkxIDEyMDIuMTcgODYuNDUgQzEyMDUuMjEgODYuOTEgMTIwNS43NCA4Ni45NiAxMjA5LjQyIDg3LjE3IEMxMjEyLjUzIDg3LjM2IDEyMTIuNTkgODcuMzcgMTIyMC41MCA4OS4xOCBDMTIyMi4xMCA4OS41NSAxMjI0LjIwIDkwLjExIDEyMjUuMTcgOTAuNDQgQzEyMjYuMTMgOTAuNzYgMTIyNy42MSA5MS4yMCAxMjI4LjQ1IDkxLjQzIEMxMjI5LjI5IDkxLjY1IDEyMzAuNDIgOTIuMDIgMTIzMC45NSA5Mi4yNCBDMTIzMS40OCA5Mi40NyAxMjMzLjE5IDkzLjE1IDEyMzQuNzUgOTMuNzYgQzEyNDcuMDYgOTguNTcgMTI2MC44MCAxMDcuNjEgMTI2OS42MCAxMTYuNjkgQzEyNzEuNTMgMTE4LjY4IDEyNzEuODMgMTE5LjM4IDEyNzEuMTggMTIwLjQzIEMxMjcwLjg2IDEyMC45NyAxMjY0Ljg4IDEyNi4yNyAxMjYwLjU4IDEyOS44NCBDMTI1OS4yMSAxMzAuOTggMTI1Ny4wMyAxMzIuODQgMTI1NS43NSAxMzMuOTggQzEyNTQuNDcgMTM1LjExIDEyNTIuMjYgMTM2Ljk5IDEyNTAuODQgMTM4LjE0IEMxMjQ5LjQzIDEzOS4zMCAxMjQ3LjU1IDE0MC44OSAxMjQ2LjY4IDE0MS42NyBDMTI0NC45NiAxNDMuMTkgMTI0MS41MiAxNDYuMTMgMTIzOS41MCAxNDcuNzkgQzEyMzguODEgMTQ4LjM2IDEyMzcuMzEgMTQ5LjY2IDEyMzYuMTcgMTUwLjY3IEMxMjMyLjU1IDE1My44OCAxMjMyLjQ1IDE1My44OCAxMjI5LjMwIDE1MS4wMiBDMTIyMi43MSAxNDUuMDMgMTIxMy44MyAxNDAuMDQgMTIwNy4zOCAxMzguNjggQzEyMDYuNDUgMTM4LjQ4IDEyMDUuMTUgMTM4LjE0IDEyMDQuNTAgMTM3LjkyIEMxMjAwLjk0IDEzNi43MSAxMTg5LjI0IDEzNi42OSAxMTg1LjQwIDEzNy44OSBDMTE4NC40MCAxMzguMjEgMTE4Mi45MiAxMzguNTkgMTE4Mi4xMSAxMzguNzQgQzExNzMuNDkgMTQwLjM1IDExNjEuNjYgMTQ4LjI2IDExNTQuODkgMTU2LjkzIEMxMTUyLjAxIDE2MC42MyAxMTQ4LjAyIDE2Ny43NCAxMTQ2LjkxIDE3MS4xNiBDMTE0Ni43NSAxNzEuNjcgMTE0Ni40NCAxNzIuNDcgMTE0Ni4yMyAxNzIuOTYgQzExNDQuNjAgMTc2LjYyIDExNDIuOTUgMTg3LjcwIDExNDMuMzQgMTkyLjMzIEMxMTQzLjcyIDE5Ni45MyAxMTQ1LjMzIDIwNS4zNSAxMTQ2LjE0IDIwNi45NiBDMTE0Ni4zMSAyMDcuMzAgMTE0Ni43MCAyMDguMjYgMTE0Ny4wMCAyMDkuMDggQzExNTIuMzMgMjIzLjY2IDExNjUuMDkgMjM2LjI0IDExNzkuMzkgMjQxLjAxIEMxMTg1LjI1IDI0Mi45NyAxMTg4LjcxIDI0My40NCAxMTk2LjAwIDI0My4yOCBDMTIwNy42OCAyNDMuMDIgMTIxOC4zMiAyMzguNTIgMTIyOC4xOSAyMjkuNjYgQzEyMzAuODIgMjI3LjMwIDEyMzEuNDMgMjI3LjAzIDEyMzIuNjMgMjI3LjY2IEMxMjMzLjQ1IDIyOC4wOSAxMjM4LjM4IDIzMi4yMyAxMjQ5LjgxIDI0Mi4wOCBDMTI1MS4zMCAyNDMuMzcgMTI1My43NyAyNDUuNDYgMTI1NS4zMCAyNDYuNzMgQzEyNTYuODMgMjQ4LjAwIDEyNTkuNDcgMjUwLjI2IDEyNjEuMTcgMjUxLjc1IEMxMjYyLjg2IDI1My4yNCAxMjY1LjU0IDI1NS41MiAxMjY3LjEyIDI1Ni44MyBDMTI3Mi4xMyAyNjAuOTUgMTI3Mi4xMiAyNjAuOTcgMTI2Ni41MyAyNjYuMDUgQzEyNTcuNzEgMjc0LjA0IDEyNDguNzcgMjgwLjA1IDEyMzkuMjIgMjg0LjQwIEMxMjM3Ljk1IDI4NC45OCAxMjM2LjU4IDI4NS42MSAxMjM2LjE3IDI4NS44MCBDMTIzNC43MCAyODYuNDkgMTIyOS44OCAyODguMzIgMTIyNy45OSAyODguODkgQzEyMjYuOTQgMjg5LjIxIDEyMjUuNTkgMjg5LjY3IDEyMjQuOTggMjg5LjkwIEMxMjI0LjM3IDI5MC4xMyAxMjIzLjIwIDI5MC40MyAxMjIyLjM4IDI5MC41NyBDMTIyMS41NyAyOTAuNzIgMTIyMC4yNCAyOTEuMDUgMTIxOS40MyAyOTEuMzMgQzEyMTguNjMgMjkxLjYwIDEyMTcuNTQgMjkxLjkwIDEyMTcuMDMgMjkxLjk5IEMxMjEzLjIyIDI5Mi42OCAxMjA5LjYwIDI5My4yMSAxMjA3LjIxIDI5My40MSBDMTIwNC4wNCAyOTMuNjggMTIwMi4yMCAyOTQuMDEgMTIwMC43NCAyOTQuNjAgQzExOTkuMzQgMjk1LjE1IDExODcuODcgMjk1LjE5IDExODYuODIgMjk0LjY1IFogTTUwOS45MiAyOTMuMzMgQzUwNC42OCAyOTMuMDcgNDk2Ljc1IDI5Mi4wNSA0OTQuNDMgMjkxLjM0IEM0OTMuNTUgMjkxLjA3IDQ5MS45NyAyOTAuNzMgNDkwLjkyIDI5MC41OSBDNDg5LjY4IDI5MC40MyA0ODguNTYgMjkwLjE3IDQ4Ny43MSAyODkuODQgQzQ4Ny4wMCAyODkuNTYgNDg1LjY5IDI4OS4xNCA0ODQuODEgMjg4LjkyIEM0ODIuOTMgMjg4LjQzIDQ3NS44NSAyODYuMDIgNDc0LjkwIDI4NS41NCBDNDc0LjU0IDI4NS4zNSA0NzMuMzUgMjg0Ljg1IDQ3Mi4yNSAyODQuNDIgQzQ1Ni44NCAyNzguMzggNDQwLjI4IDI2Ni40NCA0MjUuNjggMjUwLjg0IEM0MjEuNDYgMjQ2LjMzIDQyMS4yOCAyNDUuNjYgNDIzLjc5IDI0My45MCBDNDI0LjQxIDI0My40NiA0MjYuNjggMjQxLjg2IDQyOC44MyAyNDAuMzMgQzQzOC42MyAyMzMuMzkgNDQ0LjA0IDIyOS41NiA0NDcuMzMgMjI3LjI1IEM0NDguNzUgMjI2LjI2IDQ1MC44MiAyMjQuNzkgNDUxLjkyIDIyNC4wMCBDNDUzLjAyIDIyMy4yMSA0NTQuNTIgMjIyLjE1IDQ1NS4yNSAyMjEuNjUgQzQ1Ni42MCAyMjAuNzIgNDU4LjYyIDIxOS4yOSA0NjIuNTkgMjE2LjQzIEM0NjcuNTQgMjEyLjg3IDQ2OC4zMCAyMTIuNDYgNDY5LjQxIDIxMi43MyBDNDY5LjY1IDIxMi43OSA0NzEuMjAgMjE0LjE5IDQ3My4wNCAyMTYuMDIgQzQ4Mi41MiAyMjUuNDMgNDk0LjY3IDIzMy4yMyA1MDEuOTIgMjM0LjU4IEM1MDIuNzUgMjM0LjczIDUwNC4xMyAyMzUuMDcgNTA1LjAwIDIzNS4zNCBDNTA5Ljc3IDIzNi43OSA1MjAuODEgMjM2LjgzIDUyNS4xNyAyMzUuNDIgQzUyNS44NSAyMzUuMTkgNTI3LjIxIDIzNC44MiA1MjguMTkgMjM0LjYwIEM1MzUuNTIgMjMyLjg4IDU0NC4yMSAyMjYuMDggNTQ3LjA1IDIxOS44MyBDNTQ5LjY2IDIxNC4wNyA1NDkuNjggMjA1LjYzIDU0Ny4wOCAyMDAuNDkgQzU0NC4yMCAxOTQuODAgNTM1LjE3IDE4Ny43OCA1MjYuNjcgMTg0LjY2IEM1MjYuMTYgMTg0LjQ3IDUyNS4xMSAxODQuMDIgNTI0LjMzIDE4My42NiBDNTIyLjgxIDE4Mi45NiA1MjEuMzcgMTgyLjM4IDUxNy4zMyAxODAuODEgQzUxNS45MSAxODAuMjYgNTE0LjIzIDE3OS42MCA1MTMuNTggMTc5LjMzIEM1MTIuOTQgMTc5LjA2IDUxMS43OCAxNzguNjIgNTExLjAwIDE3OC4zNiBDNTEwLjIyIDE3OC4wOSA1MDkuMDIgMTc3LjY0IDUwOC4zMyAxNzcuMzYgQzUwNi45NSAxNzYuNzggNTAyLjQ3IDE3NS4wNSA1MDAuNDcgMTc0LjMyIEM0OTkuNzYgMTc0LjA2IDQ5OC43OSAxNzMuNjUgNDk4LjMwIDE3My40MCBDNDk3LjgxIDE3My4xNSA0OTYuNzggMTcyLjcxIDQ5Ni4wMCAxNzIuNDEgQzQ5NC4xNSAxNzEuNzAgNDg5LjkxIDE2OS44NyA0ODYuMTcgMTY4LjE3IEM0ODUuMTEgMTY3LjY5IDQ4My42MCAxNjcuMDEgNDgyLjgxIDE2Ni42NiBDNDU5LjUyIDE1Ni4zNCA0NDIuNTUgMTQxLjUyIDQzMy4yMCAxMjMuMzMgQzQzMS41MSAxMjAuMDUgNDI5LjU2IDExNC42OSA0MjguOTIgMTExLjU4IEM0MjguNjkgMTEwLjQ4IDQyOC4zMSAxMDkuMDIgNDI4LjA4IDEwOC4zMyBDNDI3LjYxIDEwNi45NyA0MjcuNTEgMTA2LjA0IDQyNy4wNyA5OS4yNSBDNDI2Ljc2IDk0LjUzIDQyNi43NCA5MC4yOSA0MjYuOTkgODcuMDAgQzQyNy4wOSA4NS43NiA0MjcuMjQgODMuMTEgNDI3LjMzIDgxLjEwIEM0MjcuNTAgNzcuNDcgNDI3LjY4IDc2LjMwIDQyOC4zMiA3NC40MyBDNDI4LjUxIDczLjg5IDQyOC44MSA3Mi41OCA0MjguOTkgNzEuNTIgQzQyOS40NiA2OC43NiA0MzEuNTUgNjIuMDQgNDMyLjU3IDYwLjA0IEM0MzIuODAgNTkuNTcgNDMzLjIyIDU4LjYyIDQzMy41MCA1Ny45MiBDNDM1Ljk3IDUxLjY5IDQ0My44NyA0MC41NiA0NTAuMTAgMzQuNDkgQzQ1NS40NCAyOS4zMSA0NjMuNDEgMjMuNDkgNDY5LjA4IDIwLjY0IEM0NjkuMzYgMjAuNTAgNDcwLjY1IDE5Ljg1IDQ3MS45NiAxOS4xOSBDNDc0LjkwIDE3LjcxIDQ3NS44MCAxNy4zMCA0NzcuOTIgMTYuNTAgQzQ3OC44MyAxNi4xNSA0ODAuMTEgMTUuNjQgNDgwLjc1IDE1LjM3IEM0ODMuMDUgMTQuMzkgNDg4LjQ2IDEyLjczIDQ5Mi4yNSAxMS44NCBDNDkzLjA3IDExLjY1IDQ5NC4yNyAxMS4zMSA0OTQuOTIgMTEuMDkgQzQ5NS42NyAxMC44MyA0OTYuOTggMTAuNTkgNDk4LjYzIDEwLjQyIEM1MDAuNTIgMTAuMjIgNTAxLjY2IDEwLjAwIDUwMy4wMyA5LjU4IEM1MDQuNTQgOS4xMCA1MDUuMjkgOC45NyA1MDcuMjMgOC44NCBDNTIwLjI1IDcuOTcgNTMzLjQwIDguMzMgNTM3Ljc4IDkuNjggQzUzOC43OCA5Ljk4IDU0MC4yNiAxMC4yNyA1NDEuNTggMTAuNDIgQzU0Mi45NyAxMC41NyA1NDQuNDQgMTAuODYgNTQ1LjY3IDExLjIzIEM1NDYuNzIgMTEuNTUgNTQ4LjYzIDEyLjEyIDU0OS45MiAxMi41MCBDNTUxLjIwIDEyLjg3IDU1Mi43NyAxMy4zOCA1NTMuNDIgMTMuNjEgQzU1NC4wNiAxMy44NSA1NTUuMjcgMTQuMjkgNTU2LjExIDE0LjYwIEM1NTYuOTUgMTQuOTAgNTU4LjAxIDE1LjM0IDU1OC40NyAxNS41NyBDNTU4Ljk0IDE1LjgwIDU1OS44OCAxNi4yMiA1NjAuNTcgMTYuNTAgQzU3Mi45NyAyMS40MiA1OTAuNzAgMzUuMzkgNjAxLjE2IDQ4LjQ5IEM2MDUuMjUgNTMuNjAgNjA1LjU1IDUyLjkyIDU5Ni40OCA1OS4xNyBDNTk1LjM1IDU5Ljk1IDU5My40MSA2MS4zMCA1OTIuMTcgNjIuMTggQzU5MC45MyA2My4wNiA1ODguNDIgNjQuODIgNTg2LjU4IDY2LjA5IEM1ODQuNzUgNjcuMzYgNTgxLjEwIDY5LjkxIDU3OC40NyA3MS43NCBDNTc1Ljg0IDczLjU4IDU3Mi44MCA3NS43MCA1NzEuNzIgNzYuNDUgQzU3MC42NCA3Ny4yMCA1NjguMDIgNzkuMDMgNTY1LjkyIDgwLjUyIEM1NTguMDUgODYuMDYgNTU5LjAxIDg1Ljk1IDU1NC42NCA4MS45MCBDNTQ1LjE4IDczLjEzIDUzNC40NCA2Ny4wOCA1MjcuMDIgNjYuMzQgQzUyNS45NyA2Ni4yNCA1MjQuMDIgNjUuOTQgNTIyLjY5IDY1LjY3IEM1MTguMzggNjQuODMgNTE0LjU3IDY0Ljg1IDUxMC40MiA2NS43NSBDNTA5LjM5IDY1Ljk3IDUwNy43MyA2Ni4yMyA1MDYuNzMgNjYuMzMgQzUwNC4yNyA2Ni41NyA1MDQuMjYgNjYuNTcgNTAxLjM4IDY3LjY4IEM0OTIuOTMgNzAuOTMgNDg3LjYwIDc2LjAzIDQ4NS42NCA4Mi43NCBDNDg1LjIxIDg0LjIxIDQ4NS4wMSA5MC4xNCA0ODUuMzIgOTIuMTcgQzQ4Ni43NyAxMDEuNjQgNDk2LjY2IDExMC4zOCA1MTQuMTcgMTE3LjY3IEM1MTYuNTggMTE4LjY4IDUyMC45OSAxMjAuMzggNTIyLjE3IDEyMC43NiBDNTIyLjkzIDEyMS4wMSA1MjMuOTcgMTIxLjQwIDUyNC40OSAxMjEuNjMgQzUyNS4wMCAxMjEuODYgNTI2LjIwIDEyMi4zMCA1MjcuMTcgMTIyLjU5IEM1MjguMTMgMTIyLjg5IDUzMC43MiAxMjMuNzggNTMyLjkyIDEyNC41OCBDNTM1LjEyIDEyNS4zNyA1MzcuODIgMTI2LjM0IDUzOC45MiAxMjYuNzMgQzU0MC4wMiAxMjcuMTIgNTQxLjE2IDEyNy41NyA1NDEuNDUgMTI3LjcyIEM1NDEuNzQgMTI3Ljg3IDU0Mi42OCAxMjguMjUgNTQzLjUzIDEyOC41NyBDNTQ0LjM5IDEyOC44OCA1NDYuMTAgMTI5LjU2IDU0Ny4zMyAxMzAuMDkgQzU0OC41NyAxMzAuNjEgNTQ5Ljk2IDEzMS4xNyA1NTAuNDIgMTMxLjMzIEM1NTAuODggMTMxLjQ5IDU1MS43MCAxMzEuODUgNTUyLjI1IDEzMi4xMiBDNTUyLjgwIDEzMi40MCA1NTMuNDQgMTMyLjY4IDU1My42NyAxMzIuNzUgQzU1My45MCAxMzIuODIgNTU1LjI1IDEzMy40MCA1NTYuNjcgMTM0LjA0IEM1NzQuNDAgMTQyLjAxIDU4Ny44MiAxNTIuNDggNTk2LjUxIDE2NS4xMyBDNTk5LjcwIDE2OS43NyA2MDMuMjEgMTc2LjMxIDYwNC40OCAxODAuMDAgQzYwNC44NCAxODEuMDUgNjA1LjM0IDE4Mi4zOSA2MDUuNTggMTgyLjk3IEM2MDUuODIgMTgzLjU1IDYwNi4xNCAxODQuNjQgNjA2LjI3IDE4NS4zOSBDNjA2LjQxIDE4Ni4xNCA2MDYuNzQgMTg3LjQ2IDYwNy4wMSAxODguMzMgQzYwOC43NCAxOTQuMDAgNjA5LjU5IDIxMC41MCA2MDguNjAgMjE5LjA4IEM2MDguMDcgMjIzLjY3IDYwNy40OCAyMjcuMzYgNjA3LjAwIDIyOC45NiBDNjA2LjczIDIyOS44NSA2MDYuNDAgMjMxLjMxIDYwNi4yNiAyMzIuMjEgQzYwNi4xMSAyMzMuMTYgNjA1Ljc2IDIzNC40MCA2MDUuNDMgMjM1LjIyIEM2MDUuMTEgMjM1Ljk4IDYwNC43MSAyMzcuMTIgNjA0LjUzIDIzNy43NiBDNjAyLjk3IDI0My4zMSA1OTcuNjggMjUyLjkxIDU5Mi4zOCAyNTkuNzkgQzU4NC4zNyAyNzAuMjAgNTcxLjM2IDI4MC4yMSA1NjAuMDQgMjg0LjY4IEM1NTkuMzMgMjg0Ljk2IDU1OC42MCAyODUuMjkgNTU4LjQyIDI4NS40MCBDNTU3LjYxIDI4NS45MiA1NTEuMDQgMjg4LjE5IDU0OC40NiAyODguODQgQzU0Ny4zOSAyODkuMTIgNTQ1LjkxIDI4OS41NiA1NDUuMTggMjg5LjgzIEM1NDQuNDAgMjkwLjEyIDU0My4wNyAyOTAuNDIgNTQxLjk3IDI5MC41NyBDNTQwLjkzIDI5MC43MSA1MzkuMzAgMjkxLjA2IDUzOC4zMyAyOTEuMzQgQzUzMy4xNSAyOTIuODggNTE5LjgxIDI5My44MSA1MDkuOTIgMjkzLjMzIFogTTY0My4yNyAyODYuMDAgQzY0Mi43NCAyODUuODQgNjQyLjIzIDI4NS40MiA2NDEuOTQgMjg0LjkyIEM2NDEuODAgMjg0LjY3IDY0MS43MyAyNjYuNjkgNjQxLjY3IDIxMi42NiBDNjQxLjU5IDE0NC4zMCA2NDEuNTcgMTQwLjcxIDY0MS4yOSAxNDAuMjkgQzY0MC41NiAxMzkuMTggNjQxLjg4IDEzOS4yNiA2MjMuMDggMTM5LjE3IEM2MDQuMTUgMTM5LjA3IDYwNS41NCAxMzkuMTcgNjA0Ljg4IDEzNy45NiBDNjA0LjUzIDEzNy4zMSA2MDQuMzIgOTcuMDIgNjA0LjY2IDk1LjE4IEM2MDUuMDggOTIuOTMgNjA0LjMyIDkzLjAxIDYyNS40MiA5My4wMiBDNjQwLjYxIDkzLjAzIDY0MC40NCA5My4wNCA2NDEuMTcgOTIuMjUgTDY0MS41OCA5MS44MSBMNjQxLjY3IDY2LjY5IEM2NDEuNzUgNDAuMTMgNjQxLjcyIDQxLjEzIDY0Mi41NSA0MC4zNyBDNjQzLjI3IDM5LjY5IDY0NC4xMyAzOS42NyA2NzAuNTAgMzkuNjkgQzY5OC4wNiAzOS43MCA2OTguMDkgMzkuNzEgNjk4Ljg0IDQwLjQzIEM2OTkuNjggNDEuMjMgNjk5LjY2IDQwLjY2IDY5OS42NyA2Ni42NyBDNjk5LjY3IDk0LjEwIDY5OS41OCA5Mi4wMiA3MDAuODEgOTIuNzMgQzcwMS4zNSA5My4wNCA3MDEuODcgOTMuMDUgNzE4LjA2IDkzLjA3IEM3MzYuODAgOTMuMDkgNzM1LjY1IDkzLjAxIDczNi4zOSA5NC4zMSBDNzM2Ljg2IDk1LjEyIDczNi44NCAxMzcuMTAgNzM2LjM3IDEzNy45MCBDNzM1LjYxIDEzOS4xOCA3MzcuMTkgMTM5LjA3IDcxOC4yOCAxMzkuMTcgQzY5OS40NiAxMzkuMjYgNzAwLjgxIDEzOS4xNyA3MDAuMDYgMTQwLjQwIEM2OTkuNzYgMTQwLjkwIDY5OS43NSAxNDIuNzQgNjk5LjY3IDIxMi43OCBMNjk5LjU4IDI4NC42NCBMNjk5LjI0IDI4NS4xMSBDNjk4LjQ3IDI4Ni4xNSA3MDAuNTAgMjg2LjA4IDY3MC44MyAyODYuMTEgQzY1NS45NCAyODYuMTMgNjQzLjU0IDI4Ni4wOCA2NDMuMjcgMjg2LjAwIFogTTc1My44OSAyODUuOTkgQzc1My4yMyAyODUuNzkgNzUyLjU0IDI4NS4wMCA3NTIuNDIgMjg0LjI5IEM3NTIuMTMgMjgyLjY2IDc1Mi40MiA5NC43NSA3NTIuNzEgOTQuMjEgQzc1My4zOCA5Mi45OSA3NTAuOTQgOTMuMDggNzgxLjI1IDkzLjA5IEM4MTEuNDEgOTMuMTEgODA5LjMxIDkzLjAzIDgwOS45NSA5NC4yMCBDODEwLjQxIDk1LjA1IDgxMC40MiAyODQuMzQgODA5Ljk2IDI4NS4wNSBDODA5LjIyIDI4Ni4xNyA4MTEuNzEgMjg2LjA4IDc4MS41OSAyODYuMTEgQzc2NS4zNiAyODYuMTMgNzU0LjIwIDI4Ni4wOCA3NTMuODkgMjg1Ljk5IFogTTg2NC43MCAyODYuMDAgQzg2NC4xMiAyODUuODYgODYzLjU5IDI4NS40NiA4NjMuMjggMjg0LjkyIEM4NjMuMTMgMjg0LjY3IDg2My4wNiAyNjYuNzEgODYzLjAwIDIxMi43NSBDODYyLjkyIDE0MS44MyA4NjIuOTEgMTQwLjkxIDg2Mi41OSAxNDAuMzggQzg2MS44NyAxMzkuMTkgODYyLjk3IDEzOS4yNiA4NDQuMzMgMTM5LjE3IEM4MjUuNjkgMTM5LjA3IDgyNi44NyAxMzkuMTUgODI2LjIxIDEzNy45NiBDODI1LjcxIDEzNy4wNCA4MjUuNzYgOTQuOTEgODI2LjI2IDk0LjIyIEM4MjcuMTAgOTMuMDggODI2LjAyIDkzLjE0IDg0NC41NSA5My4wNSBDODYyLjcxIDkyLjk1IDg2MS45NiA5My4wMCA4NjIuNjIgOTIuMDMgQzg2Mi45MCA5MS42MSA4NjIuOTIgOTAuMzUgODYzLjAwIDY2LjUwIEM4NjMuMDkgMzguNDQgODYyLjk4IDQwLjcxIDg2NC4yOCA0MC4wNiBDODY1LjIxIDM5LjYwIDkxOC42OCAzOS41NyA5MTkuNzAgNDAuMDMgQzkyMS4wMiA0MC42MyA5MjAuOTEgMzguMzUgOTIxLjAwIDY2LjUxIEM5MjEuMDkgOTQuNDUgOTIwLjk5IDkyLjE0IDkyMi4yMCA5Mi43NyBDOTIzLjA5IDkzLjIzIDk4NS4wOCA5My4xMyA5ODUuOTkgOTIuNjcgQzk4Ny4yNSA5Mi4wMyA5ODcuMTcgOTMuOTYgOTg3LjE3IDY2LjI5IEM5ODcuMTcgMzguNTAgOTg3LjA2IDQwLjc2IDk4OC40MiA0MC4wOCBDOTg5LjM3IDM5LjYxIDEwNDIuODIgMzkuNTUgMTA0My44NiA0MC4wMyBDMTA0NS4xOCA0MC42MyAxMDQ1LjA4IDM4LjU3IDEwNDUuMTIgNjQuNjcgQzEwNDUuMTcgOTMuNTMgMTA0NS4xNCA5MS42OSAxMDQ1LjY3IDkyLjI1IEMxMDQ2LjQwIDkzLjA0IDEwNDYuMTUgOTMuMDMgMTA2Mi45MiA5My4wMiBDMTA4MC4yNCA5My4wMSAxMDgwLjc4IDkzLjA0IDEwODEuNTcgOTMuODMgTDEwODIuMDggOTQuMzQgTDEwODIuMjEgOTkuODggQzEwODIuNDkgMTExLjcwIDEwODIuMjkgMTM3LjE2IDEwODEuOTIgMTM3LjkyIEMxMDgxLjI1IDEzOS4yNSAxMDgyLjQ4IDEzOS4xNyAxMDY0LjAzIDEzOS4xNyBDMTA0Ni40MSAxMzkuMTcgMTA0Ni40OCAxMzkuMTYgMTA0NS43NSAxNDAuMDMgQzEwNDUuMTIgMTQwLjc3IDEwNDUuMTUgMTM3LjY0IDEwNDUuMTIgMjEzLjAwIEMxMDQ1LjA5IDI3Ni4xMSAxMDQ1LjA1IDI4NC40NyAxMDQ0LjgzIDI4NC45MCBDMTA0NC43MCAyODUuMTcgMTA0NC4zNyAyODUuNTQgMTA0NC4xMSAyODUuNzQgTDEwNDMuNjQgMjg2LjA4IEwxMDE2LjIwIDI4Ni4wOCBDOTg1Ljg2IDI4Ni4wOCA5ODguMTkgMjg2LjE2IDk4Ny40OSAyODUuMTEgQzk4Ny4yOCAyODQuODAgOTg3LjI0IDI3NC41NCA5ODcuMTcgMjEyLjkyIEM5ODcuMTIgMTcxLjExIDk4Ny4wMiAxNDAuOTQgOTg2LjkzIDE0MC43NSBDOTg2LjYxIDE0MC4wMiA5ODUuOTUgMTM5LjUxIDk4NS4xMCAxMzkuMzQgQzk4NC41MiAxMzkuMjIgOTc0LjU4IDEzOS4xOCA5NTMuNTAgMTM5LjIxIEM5MTkuODIgMTM5LjI1IDkyMi4yMCAxMzkuMTggOTIxLjQzIDE0MC4yMiBMOTIxLjA4IDE0MC42OSBMOTIxLjAwIDIxMi42NCBDOTIwLjkyIDI4MS4wMyA5MjAuOTAgMjg0LjYyIDkyMC42MiAyODUuMDUgQzkxOS44OCAyODYuMTcgOTIyLjM3IDI4Ni4wOCA4OTIuMzQgMjg2LjExIEM4NzcuNDQgMjg2LjEyIDg2NS4wMCAyODYuMDggODY0LjcwIDI4Ni4wMCBaIE0xMjg5LjMyIDI4Ni4wMSBDMTI4OC41NSAyODUuNzcgMTI4OC4xNyAyODUuNTAgMTI4Ny44OCAyODQuOTUgQzEyODcuNTMgMjg0LjMyIDEyODcuMzEgMjAuNTYgMTI4Ny42NiAxOC4zNCBDMTI4Ny43OSAxNy40OSAxMjg3LjkzIDE3LjE2IDEyODguMzMgMTYuNzYgTDEyODguODQgMTYuMjUgTDEzMTYuNDYgMTYuMjUgQzEzNDcuMDMgMTYuMjUgMTM0NC42MCAxNi4xNyAxMzQ1LjIyIDE3LjIzIEMxMzQ1LjM3IDE3LjUwIDEzNDUuNDQgMjcuNDkgMTM0NS41MCA2MS4wOCBDMTM0NS41OCAxMDIuMjggMTM0NS42MCAxMDQuNjEgMTM0NS44OCAxMDUuMTIgQzEzNDYuNDggMTA2LjIyIDEzNDcuMTUgMTA2LjA1IDEzNDkuNzQgMTA0LjEwIEMxMzU1LjIwIDEwMC4wMCAxMzYxLjY3IDk2LjIyIDEzNjcuMTcgOTMuOTIgQzEzNjguNDAgOTMuNDAgMTM3MC4wOSA5Mi42OSAxMzcwLjkyIDkyLjMzIEMxMzcxLjc0IDkxLjk4IDEzNzIuODggOTEuNTcgMTM3My40NSA5MS40MyBDMTM3NC4wMyA5MS4yOCAxMzc1LjA2IDkwLjkzIDEzNzUuNzQgOTAuNjYgQzEzNzcuMjYgOTAuMDUgMTM3OS44NCA4OS40MyAxMzg2Ljc4IDg4LjAxIEMxMzkyLjgyIDg2Ljc3IDE0MDkuNjQgODYuNzUgMTQxNC45NSA4Ny45OCBDMTQxNi4xMiA4OC4yNSAxNDE3LjQ2IDg4LjUyIDE0MTcuOTIgODguNTggQzE0MTkuNDUgODguNzggMTQyNC45NSA5MC4xNiAxNDI2LjE5IDkwLjY1IEMxNDI2Ljg3IDkwLjkyIDE0MjguMDAgOTEuMzAgMTQyOC43MiA5MS40OSBDMTQyOS40NCA5MS42OSAxNDMwLjM5IDkyLjAyIDE0MzAuODIgOTIuMjQgQzE0MzEuMjUgOTIuNDYgMTQzMi4zMiA5Mi45MiAxNDMzLjE4IDkzLjI2IEMxNDQ1LjcyIDk4LjE2IDE0NTguNzQgMTA4LjExIDE0NjcuNzQgMTE5LjY3IEMxNDcxLjcyIDEyNC43NyAxNDc2LjY0IDEzMy4wMyAxNDc4LjUwIDEzNy43MyBDMTQ3OC43NSAxMzguMzggMTQ3OS4yNyAxMzkuNjcgMTQ3OS42NSAxNDAuNTggQzE0ODAuMDMgMTQxLjUwIDE0ODAuNTYgMTQyLjkzIDE0ODAuODMgMTQzLjc2IEMxNDgxLjA5IDE0NC41OSAxNDgxLjU0IDE0NS44MyAxNDgxLjgxIDE0Ni41MiBDMTQ4Mi4wOCAxNDcuMjEgMTQ4Mi40MCAxNDguNDEgMTQ4Mi41MSAxNDkuMTggQzE0ODIuNjIgMTQ5Ljk1IDE0ODIuOTUgMTUxLjM3IDE0ODMuMjUgMTUyLjMzIEMxNDgzLjk1IDE1NC41NiAxNDgzLjkyIDE1NC40MiAxNDg0LjMzIDE1Ny42NyBDMTQ4NC41MiAxNTkuMTggMTQ4NC45OCAxNjIuMjAgMTQ4NS4zNCAxNjQuMzggTDE0ODYuMDAgMTY4LjM1IEwxNDg2LjAwIDIyNi4zNyBMMTQ4Ni4wMCAyODQuMzkgTDE0ODUuMjYgMjg1LjEwIEMxNDg0LjA2IDI4Ni4yNSAxNDg1LjY2IDI4Ni4xOSAxNDU1LjkyIDI4Ni4xMyBDMTQyNi4yOCAyODYuMDggMTQyOC41MiAyODYuMTYgMTQyNy44MiAyODUuMTEgQzE0MjcuNjIgMjg0LjgwIDE0MjcuNTcgMjc3LjEwIDE0MjcuNDkgMjMxLjY3IEwxNDI3LjQwIDE3OC41OCBMMTQyNy4wMyAxNzYuOTIgQzE0MjYuODMgMTc2LjAwIDE0MjYuNTkgMTc0LjQzIDE0MjYuNDkgMTczLjQzIEMxNDI2LjI4IDE3MS4xOCAxNDI2LjE0IDE3MC41NiAxNDI1LjU0IDE2OS4wOCBDMTQyNS4yNyAxNjguNDQgMTQyNC44OCAxNjcuMzkgMTQyNC42OCAxNjYuNzUgQzE0MjMuMzUgMTYyLjY0IDE0MTkuMjcgMTU2LjI3IDE0MTUuNjYgMTUyLjY3IEMxNDExLjc1IDE0OC43NiAxNDA0LjY0IDE0NC4zNiAxNDAwLjA4IDE0My4wMyBDMTM5OS4xNyAxNDIuNzYgMTM5Ny44OCAxNDIuMzQgMTM5Ny4yMiAxNDIuMTAgQzEzOTMuMDEgMTQwLjU2IDEzNzkuMDcgMTQwLjc0IDEzNzUuMzMgMTQyLjM4IEMxMzc0LjgzIDE0Mi42MCAxMzczLjgwIDE0Mi45NSAxMzczLjA1IDE0My4xNSBDMTM2Ny4yMSAxNDQuNzAgMTM1OS42OSAxNDkuOTIgMTM1NS4xNyAxNTUuNTMgQzEzNTAuODkgMTYwLjg0IDEzNDcuMjYgMTY4LjMzIDEzNDYuNjcgMTczLjA4IEMxMzQ2LjU2IDE3My45MSAxMzQ2LjMzIDE3NS4zMyAxMzQ2LjE1IDE3Ni4yMyBDMTM0NS41NCAxNzkuMjcgMTM0NS41MSAxODIuMTEgMTM0NS41MCAyMzMuNjMgQzEzNDUuNTAgMjg5LjQxIDEzNDUuNTggMjg1LjE3IDEzNDQuNDcgMjg1Ljc4IEMxMzQzLjg4IDI4Ni4xMCAxMjkwLjM2IDI4Ni4zMyAxMjg5LjMyIDI4Ni4wMSBaIE03NzYuNzUgNzAuNTEgQzc3MC41NSA2OS44MCA3NjMuMTQgNjYuMjYgNzU3Ljg4IDYxLjUwIEM3NTMuNDAgNTcuNDQgNzQ5LjE5IDUwLjk2IDc0OC4xNSA0Ni41MiBDNzQ3Ljk2IDQ1LjczIDc0Ny41OSA0NC4zOSA3NDcuMzIgNDMuNTMgQzc0Ni4xOCAzOS45MiA3NDYuMTcgMzIuMDYgNzQ3LjMxIDI4LjM2IEM3NDcuNTkgMjcuNDggNzQ3Ljk3IDI2LjEyIDc0OC4xNiAyNS4zNSBDNzQ5Ljk5IDE3LjkwIDc1OC45OCA3LjU5IDc2Ni4yNSA0LjU5IEM3NjYuODkgNC4zMyA3NjguMDAgMy44NiA3NjguNzEgMy41NiBDNzc0LjQ3IDEuMTAgNzg0LjYzIDAuNzQgNzkxLjU5IDIuNzYgQzgwMS44OSA1Ljc0IDgxMi43NyAxNi43OCA4MTQuNjYgMjYuMTggQzgxNC44MyAyNy4wNCA4MTUuMTcgMjguNDIgODE1LjQxIDI5LjI0IEM4MTUuOTggMzEuMjIgODE2LjIzIDM0LjIxIDgxNi4wOSAzNy41OCBDODE1Ljk3IDQwLjM5IDgxNS44NyA0MS4xMCA4MTUuMjUgNDMuMjUgQzgxNS4wNCA0My45OCA4MTQuNzQgNDUuMjIgODE0LjU5IDQ2LjAwIEM4MTMuNzggNTAuMDAgODA5Ljk5IDU2LjIwIDgwNS43NiA2MC40MiBDODAwLjg3IDY1LjMwIDc5Ni4xNCA2Ny45NSA3ODguOTIgNjkuODQgTDc4Ni4yNSA3MC41NSBMNzgyLjA4IDcwLjU5IEM3NzkuNzkgNzAuNjIgNzc3LjM5IDcwLjU4IDc3Ni43NSA3MC41MSBaIi8+PC9zdmc+Cg==';
        const BOARD_SHADOW = '0 10px 28px rgba(15,23,42,0.14), 0 3px 10px rgba(15,23,42,0.10)';
        const PIECE_SHADOW = '0 4px 10px rgba(0,0,0,0.22), inset 0 1.5px 0 rgba(255,255,255,0.35), inset 0 -2px 3px rgba(0,0,0,0.15)';

        const SUPABASE_PROJECT_REF = 'ljhitfxfnbvxovdkboyw';
        const SUPABASE_ANON_KEY = 'sb_publishable_EXPx9UJ1VdFyGZniFIoJjw_lhVRGsj7';
        const SUPABASE_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co`;

        // Admin/owner account -- pinned in feed/story bar, only writer allowed on app_notices.
        const ADMIN_USER_ID = 'c5260bb4-c551-4531-801e-bf9a25379ccc';

        // Previously called but never defined anywhere -- was silently breaking essentialLoads.
        let _currentUserIsAdmin = false;
        async function loadCurrentUserRole(){
          try {
            const uid = await getCurrentUserId();
            _currentUserIsAdmin = !!uid && uid === ADMIN_USER_ID;
          } catch (e) { _currentUserIsAdmin = false; }
        }
        function isCurrentUserAdmin(){
          return _currentUserIsAdmin;
        }
        let _sbClient = null;
        const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        // ---- Form/input validation helpers ----
        // (No built-in test account: every account signs in with an emailed code.)
        function isStitchTestEmail(){ return false; }
        function isStitchTestAccount(){ return false; }
        function isValidEmail(str){
          return EMAIL_RE.test(String(str || '').trim());
        }
        const DISPOSABLE_EMAIL_DOMAINS = new Set([
          'mailinator.com','guerrillamail.com','guerrillamail.info','guerrillamail.biz',
          'guerrillamail.de','guerrillamail.net','guerrillamail.org','sharklasers.com',
          '10minutemail.com','10minutemail.net','20minutemail.com','temp-mail.org',
          'tempmail.com','tempmail.net','temp-mail.io','tempmailo.com','fakeinbox.com',
          'trashmail.com','trashmail.net','yopmail.com','yopmail.net','yopmail.fr',
          'throwawaymail.com','maildrop.cc','getnada.com','mohmal.com','moakt.com',
          'dispostable.com','mintemail.com','mytemp.email','emailondeck.com',
          'discard.email','discardmail.com','spamgourmet.com','mailnesia.com',
          'mailcatch.com','mailnull.com','fakemailgenerator.com','tempinbox.com',
          'burnermail.io','anonaddy.com','moakt.ws','luxusmail.org','tmail.ws',
          'inboxbear.com','emailfake.com','tempr.email','crazymailing.com',
          'harakirimail.com','mailtemp.info','onlinesbi.com','tempmailaddress.com',
        ]);
        function isDisposableEmail(str){
          const v = String(str || '').trim().toLowerCase();
          const at = v.lastIndexOf('@');
          if (at === -1) return false;
          const domain = v.slice(at + 1);
          return DISPOSABLE_EMAIL_DOMAINS.has(domain);
        }
        const PHONE_RE = /^\+?[0-9]([0-9\s\-().]{5,17})[0-9]$/;
        function isValidPhone(str){
          const v = String(str || '').trim();
          if (!v) return false;
          if (!PHONE_RE.test(v)) return false;
          const digits = v.replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        }
        const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' -]{0,49}$/;
        function isValidName(str){
          return NAME_RE.test(String(str || '').trim());
        }
        const URL_RE = /^(https?:\/\/)?[^\s]+\.[a-z]{2,}([/?#][^\s]*)?$/i;
        function isValidUrl(str){
          return URL_RE.test(String(str || '').trim());
        }
        function ensureUrlScheme(str){
          const v = String(str || '').trim();
          return /^https?:\/\//i.test(v) ? v : `https://${v}`;
        }
        function openExternalUrl(url){
          if (!url) return;
          // Private chat files need a signed link
          if (typeof chatMediaResolve === 'function' && /\/storage\/v1\/object\/(?:public|sign|authenticated)\/(?:chat-media|chat-voice-notes)\//.test(url)) {
            const w = window.open('', '_blank');
            chatMediaResolve(url).then(u => { if (w) w.location.href = u; else window.open(u, '_blank'); });
            return;
          }
          window.open(ensureUrlScheme(url), '_blank');
        }

        // ---- Shared typed date input (DD/MM/YYYY) ----
        function formatTypedDateDigits(raw){
          const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
          let out = digits.slice(0, 2);
          if (digits.length > 2) out += '/' + digits.slice(2, 4);
          if (digits.length > 4) out += '/' + digits.slice(4, 8);
          return out;
        }
        // -> { iso, error }. An empty box is always valid (iso '')
        function parseTypedDateDDMMYYYY(typed, opts){
          opts = opts || {};
          const str = String(typed || '').trim();
          if (!str) return { iso: '', error: null };
          const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
          if (!m) return { iso: '', error: 'Please enter the full date as DD/MM/YYYY.' };
          const day = parseInt(m[1], 10), month = parseInt(m[2], 10), year = parseInt(m[3], 10);
          if (year < 1900) return { iso: '', error: 'Please enter a valid year.' };
          const dt = new Date(year, month - 1, day);
          if (month < 1 || month > 12 || dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
            return { iso: '', error: "That date doesn't look right. Please check the day and month." };
          }
          const today = new Date(); today.setHours(0, 0, 0, 0);
          if (opts.allowFuture === false && dt.getTime() > today.getTime()) return { iso: '', error: "That date can't be in the future." };
          if (opts.allowPast === false && dt.getTime() < today.getTime()) return { iso: '', error: "That date can't be in the past." };
          return { iso: `${m[3]}-${m[2]}-${m[1]}`, error: null };
        }
        // 'YYYY-MM-DD' -> 'DD/MM/YYYY', for pre-filling a typed-date box from a saved value.
        function isoToTypedDate(iso){
          const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
          return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
        }
        // The hint line every typed-date box should show underneath it.
        function typedDateHintHTML(){
          return `<div style="font-size:11px;color:#9ca3af;margin-top:6px;">Format: DD/MM/YYYY (e.g. 14/03/2026)</div>`;
        }

        const blueCardPalette = [
          ['#1e90ff', '#1671cc'], 
          ['#4169e1', '#3151b0'], 
          ['#006994', '#00506f'], 
          ['#0a2540', '#061729'], 
        ];
        // ---- Card visual helpers (colors/motifs for list cards) ----
        function blueCardIndex(item, fallbackIndex){
          if (typeof item.colorIndex === 'number') return item.colorIndex;
          return fallbackIndex || 0;
        }
        function blueCardMotifIndex(item, fallbackIndex){
          if (typeof item.motifIndex === 'number') return item.motifIndex;
          return fallbackIndex || 0;
        }
        function blueCardBackgroundStyle(item, fallbackIndex){
          const [from, to] = blueCardPalette[blueCardIndex(item, fallbackIndex) % blueCardPalette.length];
          return `background:linear-gradient(135deg,${from},${to});`;
        }

        // ---- Platform detection + Supabase/auth setup ----
        function isNativeApp(){
          try {
            return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
          } catch (e) { return false; }
        }
        window.__stitchBootAt = Date.now();
        // The installed app (home-screen icon) keeps people signed in; a normal browser tab does not
        function isInstalledApp(){
          try {
            return isNativeApp() || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
          } catch (e) { return false; }
        }

        // ---- Upload guard: checks what is really inside a file before it is stored ----
        // Looks at the first bytes (the "magic numbers"), not the name or the type the browser reports.
        // A script, web page or program renamed to .jpg, .pdf or anything else is refused.
        const STITCH_BAD_NAME = /\.(php\d?|phtml|phar|jsp|asp|aspx|cgi|pl|py|rb|sh|bash|bat|cmd|com|exe|dll|msi|scr|js|mjs|cjs|html?|xhtml|svg|xml|swf|jar|apk|vbs|ps1|htaccess)(\.|$)/i;
        const STITCH_EXT_FAMILY = {
          jpg:'image', jpeg:'image', png:'image', gif:'image', webp:'image', heic:'image', heif:'image', avif:'image',
          pdf:'pdf', docx:'office', pptx:'office', xlsx:'office', doc:'ole', xls:'ole', ppt:'ole', zip:'zip', csv:'text', txt:'text',
          mp4:'av', m4v:'av', mov:'av', webm:'av', mkv:'av', m4a:'av', mp3:'av', ogg:'av', opus:'av', wav:'av', aac:'av', '3gp':'av'
        };
        const STITCH_OFFICE_MIME = {
          docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        };
        const STITCH_OLE_MIME = { doc:'application/msword', xls:'application/vnd.ms-excel', ppt:'application/vnd.ms-powerpoint' };

        function stitchSniffBytes(b){
          const at = (i) => b[i] === undefined ? -1 : b[i];
          const str = (i, n) => String.fromCharCode.apply(null, Array.prototype.slice.call(b, i, i + n));
          if (at(0) === 0xFF && at(1) === 0xD8 && at(2) === 0xFF) return { family: 'image', mime: 'image/jpeg' };
          if (at(0) === 0x89 && str(1, 3) === 'PNG' && at(4) === 0x0D && at(5) === 0x0A && at(6) === 0x1A && at(7) === 0x0A) return { family: 'image', mime: 'image/png' };
          if (str(0, 6) === 'GIF87a' || str(0, 6) === 'GIF89a') return { family: 'image', mime: 'image/gif' };
          if (str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP') return { family: 'image', mime: 'image/webp' };
          if (str(0, 4) === 'RIFF' && str(8, 4) === 'WAVE') return { family: 'av', mime: 'audio/wav' };
          if (str(4, 4) === 'ftyp') {
            const brand = str(8, 4);
            if (/^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(brand)) return { family: 'image', mime: 'image/heic' };
            if (/^(avif|avis)$/.test(brand)) return { family: 'image', mime: 'image/avif' };
            if (brand === 'qt  ') return { family: 'av', mime: 'video/quicktime' };
            if (/^M4A/.test(brand)) return { family: 'av', mime: 'audio/mp4' };
            return { family: 'av', mime: 'video/mp4' };
          }
          if (at(0) === 0x1A && at(1) === 0x45 && at(2) === 0xDF && at(3) === 0xA3) return { family: 'av', mime: 'video/webm' };
          if (str(0, 4) === 'OggS') return { family: 'av', mime: 'audio/ogg' };
          if (str(0, 3) === 'ID3' || (at(0) === 0xFF && (at(1) & 0xE0) === 0xE0)) return { family: 'av', mime: 'audio/mpeg' };
          if (str(0, 5) === '%PDF-') return { family: 'pdf', mime: 'application/pdf' };
          if (at(0) === 0xD0 && at(1) === 0xCF && at(2) === 0x11 && at(3) === 0xE0 && at(4) === 0xA1 && at(5) === 0xB1) return { family: 'ole', mime: 'application/x-ole' };
          if (at(0) === 0x50 && at(1) === 0x4B && (at(2) === 3 || at(2) === 5)) {
            const head = str(30, 80);
            const office = /\[Content_Types\]\.xml|_rels\/|docProps\/|word\/|ppt\/|xl\//.test(head);
            return { family: office ? 'office' : 'zip', mime: office ? 'application/x-office' : 'application/zip' };
          }
          // Windows programs, Linux programs, Mac programs and shell scripts are never allowed
          if ((at(0) === 0x4D && at(1) === 0x5A) || (at(0) === 0x7F && str(1, 3) === 'ELF') || (at(0) === 0x23 && at(1) === 0x21) ||
              (at(0) === 0xCA && at(1) === 0xFE && at(2) === 0xBA && at(3) === 0xBE) || (at(0) === 0xFE && at(1) === 0xED && at(2) === 0xFA)) return { family: 'blocked', mime: null };
          // plain text: no zero bytes and valid UTF-8
          for (let i = 0; i < b.length; i++) if (b[i] === 0) return null;
          try { new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return null; }
          return { family: 'text', mime: 'text/plain' };
        }

        async function stitchVerifyUpload(path, body, opts, bucket){
          const name = String(path || '').split('/').pop() || '';
          if (STITCH_BAD_NAME.test(name)) return { ok: false, reason: 'This file name is not allowed.' };
          let blob = body;
          if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) blob = new Blob([body]);
          if (!(blob instanceof Blob)) return { ok: false, reason: 'This kind of upload is not allowed.' };
          if (!blob.size) return { ok: false, reason: 'This file is empty.' };
          const ext = (name.split('.').pop() || '').toLowerCase();
          const claimed = String((opts && opts.contentType) || blob.type || '').toLowerCase();
          let head;
          try { head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer()); } catch (e) { return { ok: false, reason: 'Could not read this file.' }; }
          const sn = stitchSniffBytes(head);
          if (!sn || sn.family === 'blocked') return { ok: false, reason: 'This file type is not allowed.' };
          // 1) the name must agree with the real contents
          const extFamily = STITCH_EXT_FAMILY[ext];
          if (extFamily && extFamily !== sn.family) return { ok: false, reason: 'This file is not really a .' + ext + ' file.' };
          // 2) the type the browser reported must agree too
          const cf = /^image\//.test(claimed) ? 'image' : /^(video|audio)\//.test(claimed) ? 'av' : claimed === 'application/pdf' ? 'pdf' :
                     /^text\//.test(claimed) ? 'text' : /officedocument/.test(claimed) ? 'office' : /^application\/(msword|vnd\.ms-)/.test(claimed) ? 'ole' :
                     /zip/.test(claimed) ? 'zip' : null;
          if (cf && cf !== sn.family) return { ok: false, reason: 'The file contents do not match its type.' };
          // 3) hidden code inside pictures, text, PDFs and Office files
          const tailStart = Math.max(0, blob.size - 262144);
          let scan = '';
          try {
            const limit = 20 * 1024 * 1024;
            if (blob.size <= limit) scan = new TextDecoder('latin1').decode(await blob.arrayBuffer());
            else scan = new TextDecoder('latin1').decode(await blob.slice(0, 524288).arrayBuffer()) + new TextDecoder('latin1').decode(await blob.slice(tailStart).arrayBuffer());
          } catch (e) {}
          if (sn.family === 'image' && /<\?php|<script|<%@|<iframe|<svg|<html|javascript:/i.test(scan)) return { ok: false, reason: 'This picture contains hidden code.' };
          if (sn.family === 'text' && /<\?php|<script|<%@|<iframe|<html|<!doctype|<svg/i.test(scan)) return { ok: false, reason: 'This text file contains code.' };
          // Scripts, launch actions and embedded files are blocked. A plain "open at this page / zoom" setting (/OpenAction [page /FitH null]),
          // which every jsPDF file carries, is not a script, so it is allowed; OpenAction is not checked on its own, because a dangerous action still needs /JavaScript, /JS or /Launch, which are blocked. Compressed page data (streams) is skipped so random bytes in slide images cannot trigger a false block.
          if (sn.family === 'pdf' && /\/(?:Launch|JavaScript|EmbeddedFiles?)\b|\/JS[ \t\r\n]*[(<]/.test(scan.replace(/stream\r?\n[\s\S]*?endstream/g, 'stream endstream'))) return { ok: false, reason: 'This PDF contains scripts or attachments.' };
          if (sn.family === 'office' && /vbaProject\.bin|\.exe|\.dll/i.test(scan)) return { ok: false, reason: 'This document contains macros or programs.' };
          // always store with the type we measured, never the type the sender claimed
          let mime = sn.mime;
          if (sn.family === 'office') mime = STITCH_OFFICE_MIME[ext] || 'application/octet-stream';
          if (sn.family === 'ole') mime = STITCH_OLE_MIME[ext] || 'application/octet-stream';
          // WebM and MP4 look the same on the inside whether they hold video or only sound, so a voice note recorded
          // on a phone (audio/webm, audio/mp4) reads as video. When the sender said it is audio (or it is going into the
          // voice-notes bucket), keep it as audio so the voice-notes bucket accepts it.
          if (sn.family === 'av' && /^video\//.test(mime || '') && mime !== 'video/quicktime' &&
              (/^audio\//.test(claimed) || bucket === 'chat-voice-notes')) mime = 'audio/' + mime.split('/')[1];
          return { ok: true, mime, body: blob };
        }
        window.stitchVerifyUpload = stitchVerifyUpload;

        // Upload limits: the same size and file-type rules the backend storage buckets enforce.
        // Checked before uploading so people get a clear message instead of a failed upload.
        const STITCH_MB = 1024 * 1024;
        const STITCH_BUCKET_LIMITS = {
          'ai-chat-media':            { max: 20 * STITCH_MB, what: 'Files' },
          'application-documents':    { max: 10 * STITCH_MB, what: 'Documents' },
          'chat-media':               { max: 10 * STITCH_MB, what: 'Files in chats' },
          'chat-voice-notes':         { max: 10 * STITCH_MB, what: 'Voice notes', types: ['audio/'] },
          'classwork-files':          { max: 50 * STITCH_MB, what: 'Classwork files' },
          'course-media':             { max: 30 * STITCH_MB, what: 'Course files', types: ['image/jpeg','image/png','image/gif','image/webp','image/heic','image/heif','image/avif','video/','audio/','application/pdf','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.','text/plain','application/zip','application/octet-stream'] },
          'lecture-files':            { max: 50 * STITCH_MB, what: 'Lecture files', types: ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.','application/vnd.ms-powerpoint','application/vnd.ms-excel','text/plain','image/','video/'] },
          'opportunity-covers':       { max: 5 * STITCH_MB,  what: 'Cover photos', types: ['image/jpeg','image/png','image/webp'] },
          'post-media':               { max: 15 * STITCH_MB, what: 'Post photos and videos', types: ['image/jpeg','image/png','image/gif','image/webp','image/heic','image/heif','image/avif','video/','audio/','application/octet-stream'] },
          'poster-business-documents':{ max: 15 * STITCH_MB, what: 'Business documents' },
          'poster-id-documents':      { max: 15 * STITCH_MB, what: 'ID documents' },
          'poster-photos':            { max: 10 * STITCH_MB, what: 'Photos', types: ['image/jpeg','image/png','image/webp'] },
          'poster-proof-of-residence':{ max: 15 * STITCH_MB, what: 'Documents' },
          'poster-selfies':           { max: 15 * STITCH_MB, what: 'Selfies' },
          'profile-photos':           { max: 10 * STITCH_MB, what: 'Profile photos', types: ['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif'] },
          'resource-files':           { max: 50 * STITCH_MB, what: 'Resources', types: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'] },
          'resume-files':             { max: 10 * STITCH_MB, what: 'CVs' },
        };
        window.STITCH_BUCKET_LIMITS = STITCH_BUCKET_LIMITS;
        function stitchFmtMB(n){ const v = n / STITCH_MB; return (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + ' MB'; }
        // Returns null when fine, or a short reason when the bucket would refuse it
        function stitchBucketCheck(bucket, size, mime){
          const L = STITCH_BUCKET_LIMITS[bucket]; if (!L) return null;
          if (size && size > L.max) return `${L.what} can be up to ${stitchFmtMB(L.max)}. This one is ${stitchFmtMB(size)}.`;
          if (L.types && mime) { const m = String(mime).toLowerCase().split(';')[0]; if (!L.types.some(t => t.endsWith('/') || t.endsWith('.') ? m.startsWith(t) : m === t)) return `This kind of file can't be uploaded here.`; }
          return null;
        }
        window.stitchBucketCheck = stitchBucketCheck;
        // One clear message, even when several files fail together
        let __limitMsgAt = 0;
        function stitchUploadRefused(title, reason){
          const now = Date.now(); if (now - __limitMsgAt < 1500) return; __limitMsgAt = now;
          try { if (typeof openAppAlertModal === 'function') { openAppAlertModal(reason, title); return; } } catch (e) {}
          try { if (typeof pushInAppNotification === 'function') pushInAppNotification(title, reason); } catch (e) {}
        }
        window.stitchUploadRefused = stitchUploadRefused;

        function getSupabaseClient(){
          if (SUPABASE_PROJECT_REF === 'YOUR_PROJECT_REF' || !window.supabase) return null;
          if (!_sbClient) {
            const native = isInstalledApp();
            _sbClient = window.supabase.createClient(
              `https://${SUPABASE_PROJECT_REF}.supabase.co`,
              SUPABASE_ANON_KEY,
              {
                auth: {
                  persistSession: true,
                  autoRefreshToken: true,
                  storage: native ? window.localStorage : window.sessionStorage,
                  storageKey: 'stitch-auth',
                }
              }
            );
            try {
              // Show the upload progress card for every storage upload (display only).
              const __st = _sbClient.storage, __from = __st.from.bind(__st);
              __st.from = function (bucket) {
                const api = __from(bucket);
                try {
                  const __up = api.upload.bind(api);
                  api.upload = function (path, body, opts) {
                    // 1) size first: no need to read a file the bucket would refuse anyway
                    const sz = (body && (body.size || body.byteLength)) || 0;
                    const early = stitchBucketCheck(bucket, sz, null);
                    if (early) {
                      stitchUploadRefused('File too large', early);
                      console.warn('Upload over the limit:', bucket, path, sz);
                      const e0 = new Error(early); e0.status = 413;
                      return Promise.resolve({ data: null, error: e0 });
                    }
                    const p = stitchVerifyUpload(path, body, opts, bucket).then(r => {
                      if (!r.ok) {
                        try { if (typeof pushInAppNotification === 'function') pushInAppNotification('File blocked', r.reason); } catch (e) {}
                        console.warn('Upload blocked:', path, r.reason);
                        return { data: null, error: new Error(r.reason) };
                      }
                      // 2) file type, using what the file really is
                      const bad = stitchBucketCheck(bucket, 0, r.mime);
                      if (bad) { stitchUploadRefused("Can't upload this file", bad); return { data: null, error: new Error(bad) }; }
                      return __up(path, r.body, Object.assign({}, opts || {}, { contentType: r.mime })).then(res => {
                        // 3) if the backend still refuses it, say why in plain words
                        const er = res && res.error;
                        if (er) {
                          const msg = String(er.message || ''); const st = Number(er.statusCode || er.status || 0);
                          const L = STITCH_BUCKET_LIMITS[bucket];
                          if (st === 413 || /maximum allowed size|too large|payload/i.test(msg)) stitchUploadRefused('File too large', L ? `${L.what} can be up to ${stitchFmtMB(L.max)}.` : 'This file is too large.');
                          else if (/mime|invalid_mime_type|not supported|content type/i.test(msg)) stitchUploadRefused("Can't upload this file", "This kind of file can't be uploaded here.");
                        }
                        return res;
                      });
                    });
                    try { return window.StitchUploadProgress ? window.StitchUploadProgress.wrap(p, body, path) : p; } catch (e) { return p; }
                  };
                } catch (e) {}
                return api;
              };
            } catch (e) {}
            let __feedShuffleUid = null;
            _sbClient.auth.onAuthStateChange((event, session) => {
              // New login (or sign-out) = fresh random feed order
              const __uid = (session && session.user && session.user.id) || null;
              // SECURITY: a different account just signed in while ANOTHER account's data is still
              // in memory (e.g. switched in another tab). Reload so nothing carries over.
              if (event === 'SIGNED_IN' && __uid && typeof userStateLoadedForUserId !== 'undefined'
                  && userStateLoadedForUserId && userStateLoadedForUserId !== __uid) {
                try {
                  const __last = Number(sessionStorage.getItem('stitchSwitchReloadAt') || 0);
                  if (Date.now() - __last > 10000) {
                    sessionStorage.setItem('stitchSwitchReloadAt', String(Date.now()));
                    location.reload();
                    return;
                  }
                } catch (e) {}
              }
              if (event === 'SIGNED_OUT' || (event === 'SIGNED_IN' && __uid !== __feedShuffleUid)) {
                if (typeof resetFeedShuffle === 'function') resetFeedShuffle();
                if (typeof window.wsResetQuote === 'function') window.wsResetQuote();   // fresh Workspace motivation on every sign-in
              }
              if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') __feedShuffleUid = __uid;
              if (event === 'SIGNED_OUT') __feedShuffleUid = null;
              if (event === 'SIGNED_OUT') {
                // On a flaky connection, supabase-js can fail to refresh the access token (the request
                // times out / drops) and fires a SIGNED_OUT event even though the person never actually
                _sbClient.auth.getSession().then(({ data }) => {
                  if (data && data.session) return; // still signed in -- ignore the spurious event
                  resetCachedAuthUser();
                  // Someone mid-way through the email code screen isn't signed in yet, so a stray sign-out
                  // event must not yank them back to Get Started
                  try {
                    // Mid sign-up (code screen, profile steps): a stray sign-out event must never throw them back to Get Started
                    const __g = document.getElementById('auth-gate');
                    const __ap = document.querySelector('#auth-gate .auth-panel.active');
                    if (__g && !__g.classList.contains('auth-hidden') && __ap && __ap.id !== 'auth-panel-login') return;
                  } catch (e) {}
                  if (typeof window.authIsVerifyScreenActive === 'function' && window.authIsVerifyScreenActive()) return;
                  if (typeof window.authShowLogin === 'function') window.authShowLogin();
                }).catch(() => {
                  // If even the local session check throws, fall back to the old behavior rather than
                  // silently doing nothing
                  resetCachedAuthUser();
                  try {
                    // Mid sign-up (code screen, profile steps): a stray sign-out event must never throw them back to Get Started
                    const __g = document.getElementById('auth-gate');
                    const __ap = document.querySelector('#auth-gate .auth-panel.active');
                    if (__g && !__g.classList.contains('auth-hidden') && __ap && __ap.id !== 'auth-panel-login') return;
                  } catch (e) {}
                  if (typeof window.authIsVerifyScreenActive === 'function' && window.authIsVerifyScreenActive()) return;
                  if (typeof window.authShowLogin === 'function') window.authShowLogin();
                });
              }
            });
          }
          return _sbClient;
        }

        // ---- In-app notice banner: admin-posted, shown once per notice id ----
        const APP_NOTICES_TABLE = 'app_notices';

        // Dismissed banner ids are remembered per account: kept in the synced user state (so they
        // survive logging out/in and switching devices) and mirrored in localStorage
        let dismissedNoticeIds = [];
        function dismissedNoticeStorageKey(){
          return 'stitchDismissedNoticeIds';
        }

        function loadDismissedNoticeIdsFromStorage(){
          try {
            const raw = JSON.parse(localStorage.getItem(dismissedNoticeStorageKey()) || '[]');
            if (Array.isArray(raw)) raw.forEach(id => { if (dismissedNoticeIds.indexOf(String(id)) === -1) dismissedNoticeIds.push(String(id)); });
            const legacy = localStorage.getItem('stitchDismissedNoticeId');
            if (legacy && dismissedNoticeIds.indexOf(String(legacy)) === -1) dismissedNoticeIds.push(String(legacy));
          } catch (e) {}
        }
        loadDismissedNoticeIdsFromStorage();

        function isNoticeDismissed(noticeId){
          return dismissedNoticeIds.indexOf(String(noticeId)) !== -1;
        }

        function markNoticeDismissed(noticeId){
          const id = String(noticeId);
          if (dismissedNoticeIds.indexOf(id) === -1) dismissedNoticeIds.push(id);
          if (dismissedNoticeIds.length > 200) dismissedNoticeIds = dismissedNoticeIds.slice(-200);
          try { localStorage.setItem(dismissedNoticeStorageKey(), JSON.stringify(dismissedNoticeIds)); } catch (e) {}
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        // userAction=true (the X button) remembers the dismissal so it never comes back for this
        // account
        // Lets a top popup be swiped away (up, or sideways) as well as closed with its X button.
        function enableSwipeDismiss(el, onDismiss, baseTransform){
          if (!el) return;
          const base = baseTransform || '';
          let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, down = false, moved = false, pid = null;
          el.style.touchAction = 'none';
          el.style.willChange = 'transform, opacity';
          el.addEventListener('pointerdown', e => {
            if (e.target.closest && e.target.closest('button, a')) return;
            down = true; moved = false; pid = e.pointerId;
            sx = e.clientX; sy = e.clientY; dx = 0; dy = 0; t0 = Date.now();
            el.style.transition = 'none';
          });
          el.addEventListener('pointermove', e => {
            if (!down || e.pointerId !== pid) return;
            dx = e.clientX - sx; dy = e.clientY - sy;
            if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            if (!moved) { moved = true; try { el.setPointerCapture(pid); } catch (err) {} }
            const ry = dy > 0 ? dy * 0.15 : dy; // resist pulling down, follow swipes up
            el.style.transform = base + ' translate(' + dx + 'px,' + ry + 'px)';
            el.style.opacity = String(Math.max(0.2, 1 - Math.max(Math.abs(dx) / 300, -dy / 150)));
          });
          const end = e => {
            if (!down || (e && e.pointerId !== pid)) return;
            down = false;
            const dt = Math.max(1, Date.now() - t0);
            const flickUp = dy < -20 && (-dy / dt) > 0.4;
            const flickSide = Math.abs(dx) > 40 && (Math.abs(dx) / dt) > 0.5;
            if (moved && (dy < -40 || Math.abs(dx) > 90 || flickUp || flickSide)) {
              const goSide = Math.abs(dx) > Math.abs(dy);
              el.style.transition = 'transform .2s ease, opacity .2s ease';
              el.style.transform = base + (goSide ? ' translate(' + (dx > 0 ? 120 : -120) + '%,0)' : ' translate(' + dx + 'px,-140%)');
              el.style.opacity = '0';
              setTimeout(() => { try { onDismiss && onDismiss(); } catch (err) { el.remove(); } }, 200);
            } else {
              el.style.transition = 'transform .18s ease, opacity .18s ease';
              el.style.transform = base;
              el.style.opacity = '1';
            }
          };
          el.addEventListener('pointerup', end);
          el.addEventListener('pointercancel', end);
        }

        let latestAppNotice = null;
        function openAppNoticeDetail(){
          const n = latestAppNotice;
          if (!n) return;
          dismissAppNotice(true);
          if (typeof showNotifDetail !== 'function') return;
          let when = '';
          try { when = n.created_at ? new Date(n.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (e) {}
          showNotifDetail({ icon: 'bell', iconBg: 'bg-blue-50', iconClass: 'text-blue-600', title: n.title || 'Notice from Stittch', time: when, body: n.message || '' });
        }

        function dismissAppNotice(userAction){
          const bar = document.getElementById('app-notice-banner');
          if (bar) {
            if (userAction === true) markNoticeDismissed(bar.getAttribute('data-notice-id'));
            bar.remove();
          }
        }

        function renderAppNoticeBanner(notice){
          if (!notice || !notice.message) return;
          if (isNoticeDismissed(notice.id)) return;
          if (document.getElementById('app-notice-banner')) return; // already showing
          const bar = document.createElement('div');
          bar.id = 'app-notice-banner';
          bar.setAttribute('data-notice-id', String(notice.id));

          if (notice.image_url) {
            // With an image: a compact horizontal card
            bar.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;z-index:12000;max-width:420px;margin:0 auto;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 10px 28px rgba(15,23,42,0.22);display:flex;align-items:center;gap:12px;padding:10px 40px 10px 10px;';
            bar.innerHTML =
              '<img src="' + escapeHtml(notice.image_url) + '" alt="" style="width:64px;height:64px;flex-shrink:0;object-fit:cover;border-radius:12px;display:block;">' +
              '<div style="flex:1;min-width:0;">' +
                (notice.title ? '<div style="font-weight:700;margin-bottom:2px;color:#111827;font-size:14px;line-height:1.25;">' + escapeHtml(notice.title) + '</div>' : '') +
                '<div style="font-size:13px;line-height:1.35;color:#374151;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(notice.message) + '</div>' +
              '</div>' +
              '<button type="button" onclick="dismissAppNotice(true)" aria-label="Dismiss" style="position:absolute;top:6px;right:6px;background:rgba(0,0,0,0.08);border:none;color:#374151;border-radius:999px;width:24px;height:24px;font-size:16px;line-height:1;cursor:pointer;">×</button>';
          } else {
            bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:12000;display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:calc(10px + env(safe-area-inset-top));background:linear-gradient(135deg,' + NAVY + ',' + ROYAL + ');color:#fff;font-size:13.5px;line-height:1.4;box-shadow:0 2px 10px rgba(0,0,0,0.18);';
            bar.innerHTML =
              '<div style="flex:1;">' + (notice.title ? '<strong style="margin-right:6px;">' + escapeHtml(notice.title) + '</strong>' : '') + escapeHtml(notice.message) + '</div>' +
              '<button type="button" onclick="dismissAppNotice(true)" aria-label="Dismiss" style="flex-shrink:0;background:rgba(255,255,255,0.18);border:none;color:#fff;border-radius:999px;width:24px;height:24px;font-size:16px;line-height:1;cursor:pointer;">×</button>';
          }
          latestAppNotice = notice;
          bar.style.cursor = 'pointer';
          bar.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) return; openAppNoticeDetail(); });
          document.body.appendChild(bar);
          enableSwipeDismiss(bar, () => dismissAppNotice(true));
        }

        async function checkAppNotice(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            // Make sure this account's dismissed-banner list has loaded first, otherwise a banner the
            // person already closed could flash up again right after logging in
            if (typeof ensureUserStateLoaded === 'function') { try { await ensureUserStateLoaded(true); } catch (e) {} }
            const { data, error } = await sb.from(APP_NOTICES_TABLE)
              .select('id, title, message, image_url, active, created_at')
              .eq('active', true)
              .order('created_at', { ascending: false })
              .limit(1);
            if (error) return;
            const shown = document.getElementById('app-notice-banner');
            if (!data || !data.length) {
              latestAppNotice = null;
              // Admin retired the notice -- take it down live.
              if (shown) shown.remove();
              return;
            }
            const notice = data[0];
            latestAppNotice = notice;
            if (shown && shown.getAttribute('data-notice-id') !== String(notice.id)) shown.remove(); // a newer one replaces it
            renderAppNoticeBanner(notice);
          } catch (e) { /* a failed notice check should never block the app from loading */ }
        }

        // Keeps notices live without logging out and in: realtime, a light poll,
        // and a re-check when the app comes back to the foreground.
        let _noticeLiveStarted = false;
        function startAppNoticeLive(){
          if (_noticeLiveStarted) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          _noticeLiveStarted = true;
          try {
            sb.channel('app-notices-live')
              .on('postgres_changes', { event: '*', schema: 'public', table: APP_NOTICES_TABLE }, () => checkAppNotice())
              .subscribe();
          } catch (e) { /* polling below still covers it */ }
          visiblePoll(checkAppNotice, 180000); // realtime (above) is the fast path; this is only a safety net
          document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkAppNotice(); });
          window.addEventListener('focus', () => checkAppNotice());
          window.addEventListener('online', () => checkAppNotice());
        }

        // ---- Clock-skew resilience ----
        let _clockSkewWarned = false;
        function isClockSkewError(error){
          return !!(error && (error.code === 'PGRST303' || /JWT issued at future/i.test(error.message || '')));
        }
        async function withClockSkewRetry(sb, runQuery){
          let result = await runQuery();
          if (result && result.error && isClockSkewError(result.error)) {
            try { await sb.auth.refreshSession(); } catch (e) {  }
            result = await runQuery();
            if (result && result.error && isClockSkewError(result.error) && !_clockSkewWarned) {
              _clockSkewWarned = true;
              if (typeof openAppAlertModal === 'function') {
                openAppAlertModal("Your device's date & time looks incorrect, which is blocking sign-in with our server. Please turn on automatic date & time in your device settings, then reopen the app.");
              } else {
                console.warn("Requests are failing because this device's clock is set to the wrong time (enable automatic date & time).");
              }
            }
          }
          return result;
        }

        let _cachedAuthUser = null;
        let _cachedAuthUserPromise = null;
        // Avatar safety net: if a round profile picture fails to load, show the plain silhouette
        // instead of the browser's broken-image icon.
        document.addEventListener('error', function(e){
          try {
            const img = e.target;
            if (!img || img.tagName !== 'IMG' || img.hasAttribute('onerror') || img.dataset.avatarFallback) return;
            const isCircle = (el) => !!el && el.classList && (el.classList.contains('rounded-full') || (el.style && el.style.borderRadius === '50%'));
            const circle = isCircle(img) ? img : (isCircle(img.parentElement) ? img.parentElement : null);
            if (!circle || typeof Icon !== 'function') return;
            img.dataset.avatarFallback = '1';
            const size = Math.max(14, Math.round((circle.clientWidth || 36) * 0.5));
            const holder = document.createElement('span');
            holder.className = 'flex items-center justify-center w-full h-full';
            holder.style.color = 'inherit';
            holder.innerHTML = Icon('user', '');
            const svg = holder.querySelector('svg');
            if (svg) { svg.style.width = size + 'px'; svg.style.height = size + 'px'; }
            if (circle === img) {
              const box = document.createElement('div');
              box.className = img.className.replace(/\bobject-\w+\b/g, '');
              box.style.cssText = img.style.cssText + ';display:flex;align-items:center;justify-content:center;background:rgba(10,37,64,0.08);';
              box.appendChild(holder);
              img.replaceWith(box);
            } else {
              img.style.display = 'none';
              circle.style.display = 'flex';
              circle.style.alignItems = 'center';
              circle.style.justifyContent = 'center';
              circle.appendChild(holder);
            }
          } catch (err) {}
        }, true);

        async function getCachedAuthUser(){
          const sb = getSupabaseClient();
          if (!sb) return null;
          if (_cachedAuthUser) return _cachedAuthUser;
          if (!_cachedAuthUserPromise) {
            _cachedAuthUserPromise = sb.auth.getUser()
              .then(({ data }) => { _cachedAuthUser = (data && data.user) || null; return _cachedAuthUser; })
              .catch(() => null)
              // getUser() is a network call
              .then(async (u) => {
                if (u) return u;
                try {
                  const { data: sd } = await sb.auth.getSession();
                  const su = sd && sd.session && sd.session.user;
                  if (su) { _cachedAuthUser = su; return su; }
                } catch (e) {}
                return null;
              })
              .finally(() => { _cachedAuthUserPromise = null; });
          }
          return _cachedAuthUserPromise;
        }
        function resetCachedAuthUser(){
          _cachedAuthUser = null;
          _cachedAuthUserPromise = null;
        }
        async function getAuthAccessToken(){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const { data, error } = await sb.auth.getSession();
            if (error || !data || !data.session) return null;
            return data.session.access_token || null;
          } catch (e) { return null; }
        }

        const VAPID_PUBLIC_KEY = 'BCFlDI1Iq9xceTwPpEisRsYOArOrBxIprblgc0aI0mubQeVWjgam3kUb_WQ4kvkOzXQ82ogy5s7hi-N6xsVh0G8';
        let _pushInitDone = false;

        // ---- Web push notifications ----
        function urlBase64ToUint8Array(base64String){
          const padding = '='.repeat((4 - base64String.length % 4) % 4);
          const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
          const rawData = window.atob(base64);
          const outputArray = new Uint8Array(rawData.length);
          for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
          return outputArray;
        }

        async function initPushNotifications(){
          if (_pushInitDone) return;
          _pushInitDone = true;
          try {
            if (isNativeApp()) {
              await initNativePushNotifications();
            } else {
              await initWebPushNotifications();
            }
          } catch (e) {
            console.warn('Push notification setup skipped:', e);
          }
        }

        async function initWebPushNotifications(){
          if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;

          const registration = await navigator.serviceWorker.register('/sw.js');

          // The permission box is only ever opened from a tap (see enablePushNotifications), because
          // iPhones refuse it otherwise. Here we just keep an already-allowed device subscribed.
          if (Notification.permission !== 'granted') return;

          let subscription = await registration.pushManager.getSubscription();
          if (!subscription) {
            subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
            });
          }
          const json = subscription.toJSON();
          const { error } = await withClockSkewRetry(sb, () => sb.from('push_subscriptions').upsert({
            user_id: myId,
            platform: 'web',
            endpoint: json.endpoint,
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
            fcm_token: null,
          }, { onConflict: 'endpoint' }));
          if (error) {
            // A 400 here almost always means the `endpoint` column in push_subscriptions isn't UNIQUE,
            // so onConflict:'endpoint' has nothing to match against
            console.warn('Saving push subscription failed (see supabase-fixes.sql):', error);
          }
        }

        async function initNativePushNotifications(){
          const PushNotifications = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications;
          if (!PushNotifications) return; 
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;

          await ensureNativeNotificationChannels();

          let permStatus = await PushNotifications.checkPermissions();
          if (permStatus.receive === 'prompt' || permStatus.receive === 'prompt-with-rationale') {
            permStatus = await PushNotifications.requestPermissions();
          }
          if (permStatus.receive !== 'granted') return;

          await PushNotifications.register();

          PushNotifications.addListener('registration', async (token) => {
            try {
              const platform = (window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'android';
              await sb.from('push_subscriptions').upsert({
                user_id: myId,
                platform,
                endpoint: `native:${platform}:${token.value}`,
                p256dh: null,
                auth: null,
                fcm_token: token.value,
              }, { onConflict: 'endpoint' });
            } catch (e) { console.warn('Failed to save native push token:', e); }
          });

          PushNotifications.addListener('registrationError', (err) => {
            console.warn('Native push registration failed:', err);
          });

          PushNotifications.addListener('pushNotificationReceived', (notification) => {
            if (typeof window.showInAppNotification === 'function') {
              window.showInAppNotification(notification.title, notification.body);
            }
          });

          PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
            if (typeof window.handlePushNotificationTap === 'function') {
              window.handlePushNotificationTap(action.notification && action.notification.data);
            }
          });
        }

        // A picture that can ride along inside a notification: a normal web address, not an
        // embedded data: image (those are far too long to send)
        function notifPhotoUrl(u){
          u = (u || '').toString();
          return (/^https:\/\//i.test(u) && u.length <= 280) ? u : null;
        }
        // Initials ("Festus Nkrumah" -> "FN") and a round initials picture for people with no profile photo
        function notifInitials(name){
          const w = (name || '').toString().replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
          if (!w.length) return '';
          return ((w[0][0] || '') + (w.length > 1 ? (w[w.length - 1][0] || '') : '')).toUpperCase();
        }
        function notifInitialsIcon(name){
          try {
            const ini = notifInitials(name);
            if (!ini) return null;
            const c = document.createElement('canvas'); c.width = c.height = 192;
            const x = c.getContext('2d');
            x.fillStyle = '#e5e7eb'; x.fillRect(0, 0, 192, 192);
            x.fillStyle = '#4b5563'; x.font = '700 80px Montserrat, Arial, sans-serif';
            x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillText(ini, 96, 100);
            return c.toDataURL('image/png');
          } catch (e) { return null; }
        }
        // Best known profile picture for a person, from what this device has already loaded
        function notifAvatarFor(userId){
          if (!userId) return null;
          try {
            if (typeof convoArrays === 'function') {
              const c = convoArrays().flat().find(x => x && x.otherUserId === userId && notifPhotoUrl(x.photo));
              if (c) return notifPhotoUrl(c.photo);
            }
            if (typeof personProfileCache !== 'undefined' && personProfileCache[userId] && personProfileCache[userId].details) {
              const p = notifPhotoUrl(personProfileCache[userId].details.photo);
              if (p) return p;
            }
            if (typeof discoverPeople !== 'undefined' && Array.isArray(discoverPeople)) {
              const d = discoverPeople.find(x => x && x.id === userId && notifPhotoUrl(x.photo));
              if (d) return notifPhotoUrl(d.photo);
            }
          } catch (e) {}
          return null;
        }

        async function sendPushTo(toUserId, { title, body, tag, data, image } = {}){
          try {
            if (!toUserId) return;
            const accessToken = await getAuthAccessToken();
            if (!accessToken) return;
            // The notification shows the sender's profile picture (this person's own) next to it
            try {
              const mine = (typeof profileData !== 'undefined') ? notifPhotoUrl(profileData.photo) : null;
              const me = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
              const myName = (typeof profileData !== 'undefined') ? ((profileData.name || profileData.username || '') + '').trim().slice(0, 60) : '';
              if (toUserId !== me) {
                const extra = {};
                if (mine) extra.avatar = mine;
                if (myName) extra.name = myName; // lets the phone draw initials when there is no photo
                data = Object.assign({}, data || {}, extra);
              }
            } catch (e) {}
            await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/send-push`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY,
              },
              body: JSON.stringify({ toUserId, title, body, tag, data, image }),
            });
          } catch (e) {
            console.warn('Push notification did not send:', e);
          }
        }

        // ---- Playing sound through the device's own notification/ringtone, instead of an in-app
        // synthesized tone ----
        let _nativeChannelsReady = false;
        async function ensureNativeNotificationChannels(){
          if (_nativeChannelsReady) return;
          _nativeChannelsReady = true;
          try {
            const LocalNotifications = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
            if (!LocalNotifications || !LocalNotifications.createChannel) return;
            await LocalNotifications.createChannel({ id: 'default', name: 'Notifications', importance: 4, sound: 'default', vibration: true });
            await LocalNotifications.createChannel({ id: 'calls', name: 'Calls', importance: 5, sound: 'default', vibration: true });
          } catch (e) {  }
        }

        async function playDeviceNotificationSound(title, body, opts){
          opts = opts || {};
          // Respect the "New messages" / "Reminders and updates" switches (calls always ring)
          try { if (typeof notifAllowedFor === 'function' && !notifAllowedFor({ tag: opts.tag, kind: opts.channelId === 'calls' ? 'call' : opts.kind, type: opts.type, source: opts.source, icon: opts.iconKind })) return false; } catch (e) {}
          try {
            if (isNativeApp()) {
              const LocalNotifications = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
              if (!LocalNotifications) return false;
              const perm = await LocalNotifications.checkPermissions();
              if (perm.display !== 'granted') {
                const req = await LocalNotifications.requestPermissions();
                if (req.display !== 'granted') return false;
              }
              await LocalNotifications.schedule({
                notifications: [{
                  id: Math.floor(Math.random() * 2147483647),
                  title: title || 'Stittch',
                  body: body || '',
                  sound: 'default',
                  channelId: opts.channelId || 'default',
                }],
              });
              return true;
            }
            if ('Notification' in window && Notification.permission === 'granted') {
              // A real notification plays the phone's own sound. Android Chrome and installed apps refuse
              // "new Notification()", so go through the service worker first.
              const nopts = {
                body: body || '', silent: false, tag: opts.tag, renotify: !!opts.tag,
                icon: notifPhotoUrl(opts.icon) || notifInitialsIcon(opts.iconName) || '/assets/icon-192.png?v=2', badge: '/assets/badge-96.png?v=2',
                vibrate: opts.channelId === 'calls' ? [400, 200, 400, 200, 400] : [150],
              };
              try {
                const reg = ('serviceWorker' in navigator) ? await navigator.serviceWorker.getRegistration() : null;
                if (reg && reg.showNotification) { await reg.showNotification(title || 'Stittch', nopts); return true; }
              } catch (e) {  }
              try { new Notification(title || 'Stittch', nopts); return true; } catch (e) {  }
            }
          } catch (e) {  }
          return false;
        }

        async function sendEmailNotification({ subject, title, body, url } = {}){
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) return;
            await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/send-email`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY,
              },
              body: JSON.stringify({ subject, title, body, url }),
            });
          } catch (e) {
            console.warn('Email notification did not send:', e);
          }
        }

        async function deleteAccountRemote(){
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) return { ok: false, error: 'No active session.' };
            const res = await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/delete-account`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY,
              },
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) return { ok: false, error: (data && data.error) || ('Request failed: ' + res.status) };
            return { ok: true };
          } catch (e) {
            console.warn('Account deletion request failed:', e);
            return { ok: false, error: 'Could not reach the server. Check your connection and try again.' };
          }
        }

        // Runs fn every `ms` ONLY while the app is visible (background tabs do nothing), and runs
        // it once when the app comes back if it has been at least `ms` since the last run
        function visiblePoll(fn, ms){
          let last = Date.now();
          const run = function(){ last = Date.now(); try { const r = fn(); if (r && r.catch) r.catch(function(){}); } catch (e) {} };
          const timer = setInterval(function(){ if (document.visibilityState === 'visible') run(); }, ms);
          const onVis = function(){ if (document.visibilityState === 'visible' && Date.now() - last >= ms) run(); };
          document.addEventListener('visibilitychange', onVis);
          return { stop: function(){ clearInterval(timer); document.removeEventListener('visibilitychange', onVis); } };
        }

        const USER_STATE_TABLE = 'user_state';
        let userStateLoadedForUserId = null; 
        let userStateSaveTimer = null;
        let userStateSaveInFlight = false;
        let userStateSaveQueuedAgain = false;
        let localStateVersion = 0;
        // Serialized top-level keys as of the last successful save, so the next save can send only
        // what changed
        let userStateSavedSigs = null;
        let userStateSavedSigsFor = null;

        // ---- "Suggested for you" relevance signals ----
        const CONTENT_INTEREST_MAX = 60;
        let contentInterestAuthorIds = [];
        let contentInterestTerms = [];

        function recordContentInterestAuthor(userId){
          if (!userId) return;
          contentInterestAuthorIds = contentInterestAuthorIds.filter(id => id !== userId);
          contentInterestAuthorIds.push(userId);
          if (contentInterestAuthorIds.length > CONTENT_INTEREST_MAX) contentInterestAuthorIds.shift();
          queueSaveUserState();
        }

        function recordContentInterestTerms(text){
          if (!text) return;
          const words = String(text).toLowerCase().match(/[a-z0-9_]{3,}/g);
          if (!words) return;
          let changed = false;
          words.forEach(w => {
            if (!contentInterestTerms.includes(w)) { contentInterestTerms.push(w); changed = true; }
          });
          if (contentInterestTerms.length > CONTENT_INTEREST_MAX) contentInterestTerms = contentInterestTerms.slice(-CONTENT_INTEREST_MAX);
          if (changed) queueSaveUserState();
        }

        // Does this post line up with something the viewer has actually searched for or shown
        // interest in (a person they looked up, a hashtag/word they searched, a topic they've
        function postMatchesContentInterest(post){
          if (!post) return false;
          if (post.authorId && contentInterestAuthorIds.includes(post.authorId)) return true;
          if (!contentInterestTerms.length) return false;
          const tags = (typeof postHashtags === 'function') ? postHashtags(post) : ((typeof extractHashtags === 'function') ? extractHashtags(post.body) : []);
          if (tags.some(tag => contentInterestTerms.includes(tag))) return true;
          const body = (post.body || '').toLowerCase();
          return contentInterestTerms.some(term => body.indexOf(term) !== -1);
        }

        // ---- User state: collect, apply, and autosave to storage ----
        function scrubInlinePhotos(value){
          if (Array.isArray(value)) return value.map(scrubInlinePhotos);
          if (value && typeof value === 'object') {
            const out = {};
            for (const k in value) {
              const v = value[k];
              if (k === 'photo' && typeof v === 'string' && v.indexOf('data:') === 0) out[k] = null;
              else out[k] = (v && typeof v === 'object') ? scrubInlinePhotos(v) : v;
            }
            return out;
          }
          return value;
        }

        function collectUserState(){
          return {
            profileData: (typeof profileData !== 'undefined')
              ? ((profileData.photo && String(profileData.photo).indexOf('data:') === 0) ? { ...profileData, photo: null } : profileData)
              : undefined,
            userPoints, userCoins, userStreak, quizzesWon, quizWasPerfect,
            lastDailyQuizDate,
            aiPromptCount: (typeof aiPromptCount !== 'undefined') ? aiPromptCount : 0,
            aiPromptDate: (typeof aiPromptDate !== 'undefined') ? aiPromptDate : null,
            aiPromptWeekCount: (typeof aiPromptWeekCount !== 'undefined') ? aiPromptWeekCount : 0,
            aiPromptWeek: (typeof aiPromptWeek !== 'undefined') ? aiPromptWeek : null,
            aiPromptMonthCount: (typeof aiPromptMonthCount !== 'undefined') ? aiPromptMonthCount : 0,
            aiPromptMonth: (typeof aiPromptMonth !== 'undefined') ? aiPromptMonth : null,
            monthlyContentUsage: (typeof monthlyContentUsage !== 'undefined') ? monthlyContentUsage : { questions: 0, flashcards: 0 },
            monthlyContentUsageMonth: (typeof monthlyContentUsageMonth !== 'undefined') ? monthlyContentUsageMonth : null,
            notebookNotes, jobPlanNotes,
            mockTestScoreHistory: (typeof mockTestScoreHistory !== 'undefined') ? mockTestScoreHistory : [],
            enrolledCourseIds, courseQuizAnswers, courseQuizSubmitted, courseEnrollments,
            courseItemCompletions: (typeof courseItemCompletions !== 'undefined') ? courseItemCompletions : {},
            courseVideoPos: (typeof courseVideoPos !== 'undefined') ? courseVideoPos : {},
            jobApplications: (typeof jobApplications !== 'undefined') ? jobApplications : undefined,
            careerStartProfile: (typeof careerStartProfile !== 'undefined' && careerStartProfile) ? {
              ...careerStartProfile,
              resumeDataUrl: (careerStartProfile.resumeDataUrl && careerStartProfile.resumeDataUrl.indexOf('data:') === 0) ? '' : careerStartProfile.resumeDataUrl,
            } : (typeof careerStartProfile !== 'undefined' ? careerStartProfile : undefined),
            classSchedule, studyReminders,
            uploadedResources: (typeof uploadedResources !== 'undefined' ? uploadedResources : []).map(r => {
              const { file, ...rest } = r;
              return rest;
            }),
            // A glimpse's mediaUrl briefly starts life as a local blob: preview (see
            // GlimpsesAPI.create in feed.js) while the real file is still uploading in the background
            myGlimpses: myGlimpses.map(g => (g.mediaUrl && g.mediaUrl.indexOf('blob:') === 0) ? { ...g, mediaUrl: undefined } : g),
            blockedAccounts, quizFriends,
            feedPosts: scrubInlinePhotos((typeof feedPosts !== 'undefined') ? feedPosts : []),
            reportedPosts: (typeof reportedPosts !== 'undefined') ? Array.from(reportedPosts) : [],
            deletedPostIds: (typeof deletedPostIds !== 'undefined') ? Array.from(deletedPostIds) : [],
            notifications: (typeof notifData !== 'undefined') ? notifData : [],
            dismissedNoticeIds: dismissedNoticeIds,
            notifPurgeV1: true,
            primaryConvos: scrubInlinePhotos((typeof primaryConvos !== 'undefined') ? primaryConvos : []),
            requestConvos: scrubInlinePhotos((typeof requestConvos !== 'undefined') ? requestConvos : []),
            sentRequestConvos: scrubInlinePhotos((typeof sentRequestConvos !== 'undefined') ? sentRequestConvos : []),
            collabConvos: scrubInlinePhotos((typeof collabConvos !== 'undefined') ? collabConvos : []),
            convoMeta: scrubInlinePhotos((typeof convoMeta !== 'undefined') ? convoMeta : {}),
            favoriteConvos: (typeof favoriteConvos !== 'undefined') ? Array.from(favoriteConvos) : [],
            mutedConvoNotifs: (typeof mutedConvoNotifs !== 'undefined') ? Array.from(mutedConvoNotifs) : [],
            reportedConvos: (typeof reportedConvos !== 'undefined') ? Array.from(reportedConvos) : [],
            deletedForMeMessageIds: (typeof deletedForMeMessageIds !== 'undefined') ? Array.from(deletedForMeMessageIds) : [],
            discoverConnectedIds: (typeof discoverPeople !== 'undefined') ? discoverPeople.filter(p => p.connected).map(p => p.id) : [],
            conversationMessages,
            aiChatSessions: (typeof aiChatSessions !== 'undefined') ? aiChatSessions : [],
            aiChatSessionIdCounter: (typeof aiChatSessionIdCounter !== 'undefined') ? aiChatSessionIdCounter : 0,
            appPrefs,
            contentInterestAuthorIds: (typeof contentInterestAuthorIds !== 'undefined') ? contentInterestAuthorIds : [],
            contentInterestTerms: (typeof contentInterestTerms !== 'undefined') ? contentInterestTerms : [],
            callNotes: (typeof callNotes !== 'undefined') ? callNotes : {},
          };
        }

        function applyUserState(d, localChangedDuringLoad){
          if (!d) return;
          // Every field below now falls back to a fresh default when it's missing from `d` (instead
          // of silently leaving whatever the previous account left behind untouched)
          if (typeof profileData !== 'undefined') {
            if (localChangedDuringLoad) {
              // A local edit raced the load; don't clobber it either way.
            } else if (d.profileData && typeof d.profileData === 'object'
                       && ((profileData.name || '').trim() || (profileData.username || '').trim())
                       && (Number(profileData.updatedAt) || 0) > (Number(d.profileData.updatedAt) || 0)) {
              // The copy on the server is OLDER than an edit made on this device (the save to the server
              // was still pending, or was deferred while the account data was loading)
              if (typeof queueSaveUserState === 'function') setTimeout(queueSaveUserState, 0);
            } else if (d.profileData && typeof d.profileData === 'object'
                       && !((d.profileData.name || '').trim() || (d.profileData.username || '').trim())
                       && ((profileData.name || '').trim() || (profileData.username || '').trim())) {
              // Server copy has no name/username (e.g. saved before the profile was filled in, or a bad
              // earlier save)
              if (!profileData.photo && d.profileData.photo && !profileData.photoCleared) profileData.photo = d.profileData.photo;
              if (typeof queueSaveUserState === 'function') setTimeout(queueSaveUserState, 0);
            } else if (d.profileData && typeof d.profileData === 'object') {
              // Remember the good in-memory (cached) photo in case the server copy lost it.
              const _prevPhoto = profileData.photo, _prevCleared = profileData.photoCleared;
              // FIX: this used to Object.assign the saved data directly onto whatever profileData
              // already held in memory
              if (typeof resetProfileDataToDefault === 'function') resetProfileDataToDefault();
              Object.assign(profileData, d.profileData);
              if (!profileData.photo && _prevPhoto && !_prevCleared && !d.profileData.photoCleared) profileData.photo = _prevPhoto;
            } else if (!((profileData.name || '').trim() || (profileData.username || '').trim()) && typeof resetProfileDataToDefault === 'function') {
              resetProfileDataToDefault();
            }
          }
          userPoints = (typeof d.userPoints === 'number') ? d.userPoints : 0;
          userCoins = (typeof d.userCoins === 'number') ? d.userCoins : 500;
          userStreak = (typeof d.userStreak === 'number') ? d.userStreak : 7;
          quizzesWon = (typeof d.quizzesWon === 'number') ? d.quizzesWon : 0;
          quizWasPerfect = (typeof d.quizWasPerfect === 'boolean') ? d.quizWasPerfect : false;
          lastDailyQuizDate = (typeof d.lastDailyQuizDate === 'string') ? d.lastDailyQuizDate : null;
          if (typeof aiPromptCount !== 'undefined') aiPromptCount = (typeof d.aiPromptCount === 'number') ? d.aiPromptCount : 0;
          if (typeof aiPromptDate !== 'undefined') aiPromptDate = (typeof d.aiPromptDate === 'string') ? d.aiPromptDate : null;
          if (typeof aiPromptWeekCount !== 'undefined') aiPromptWeekCount = (typeof d.aiPromptWeekCount === 'number') ? d.aiPromptWeekCount : 0;
          if (typeof aiPromptWeek !== 'undefined') aiPromptWeek = (typeof d.aiPromptWeek === 'string') ? d.aiPromptWeek : null;
          if (typeof aiPromptMonthCount !== 'undefined') aiPromptMonthCount = (typeof d.aiPromptMonthCount === 'number') ? d.aiPromptMonthCount : 0;
          if (typeof aiPromptMonth !== 'undefined') aiPromptMonth = (typeof d.aiPromptMonth === 'string') ? d.aiPromptMonth : null;
          if (typeof monthlyContentUsage !== 'undefined') monthlyContentUsage = (d.monthlyContentUsage && typeof d.monthlyContentUsage === 'object') ? Object.assign({ questions: 0, flashcards: 0 }, d.monthlyContentUsage) : { questions: 0, flashcards: 0 };
          if (typeof monthlyContentUsageMonth !== 'undefined') monthlyContentUsageMonth = (typeof d.monthlyContentUsageMonth === 'string') ? d.monthlyContentUsageMonth : null;
          notebookNotes = Array.isArray(d.notebookNotes) ? d.notebookNotes : [];
          jobPlanNotes = Array.isArray(d.jobPlanNotes) ? d.jobPlanNotes : [];
          if (typeof mockTestScoreHistory !== 'undefined') mockTestScoreHistory = Array.isArray(d.mockTestScoreHistory) ? d.mockTestScoreHistory : [];
          enrolledCourseIds = Array.isArray(d.enrolledCourseIds) ? d.enrolledCourseIds : [];
          if (typeof jobApplications !== 'undefined') jobApplications = (d.jobApplications && typeof d.jobApplications === 'object') ? d.jobApplications : {};
          if (typeof careerStartProfile !== 'undefined') careerStartProfile = (d.careerStartProfile !== undefined) ? d.careerStartProfile : null;
          courseQuizAnswers = (d.courseQuizAnswers && typeof d.courseQuizAnswers === 'object') ? d.courseQuizAnswers : {};
          courseQuizSubmitted = (d.courseQuizSubmitted && typeof d.courseQuizSubmitted === 'object') ? d.courseQuizSubmitted : {};
          if (typeof courseItemCompletions !== 'undefined') courseItemCompletions = (d.courseItemCompletions && typeof d.courseItemCompletions === 'object') ? d.courseItemCompletions : {};
          if (typeof courseVideoPos !== 'undefined') courseVideoPos = (d.courseVideoPos && typeof d.courseVideoPos === 'object') ? d.courseVideoPos : {};
          courseEnrollments = (d.courseEnrollments && typeof d.courseEnrollments === 'object') ? d.courseEnrollments : {};
          classSchedule = Array.isArray(d.classSchedule) ? d.classSchedule : [];
          studyReminders = Array.isArray(d.studyReminders) ? d.studyReminders : [];
          // uploadedResources has no local-only carry-over anymore. Files uploaded this session
          // must survive a state load so a late load doesn't wipe them.
          {
            const serverRes = Array.isArray(d.uploadedResources) ? d.uploadedResources : [];
            const serverIds = new Set(serverRes.map(r => r && r.id));
            const sessionRes = (typeof uploadedResources !== 'undefined' && Array.isArray(uploadedResources) ? uploadedResources : [])
              .filter(r => r && r.file && !serverIds.has(r.id));
            uploadedResources = sessionRes.concat(serverRes);
            if (sessionRes.length && typeof queueSaveUserState === 'function') setTimeout(queueSaveUserState, 0);
          }
          if (typeof reregisterUploadedResources === 'function') reregisterUploadedResources();
          // Glimpses that are uploading RIGHT NOW in this tab must survive a state reload
          const liveUploadingGlimpses = (typeof glimpsesUploadingNow !== 'undefined' && typeof myGlimpses !== 'undefined')
            ? myGlimpses.filter(g => glimpsesUploadingNow.has(g.id))
            : [];
          myGlimpses = Array.isArray(d.myGlimpses) ? d.myGlimpses : [];
          // Defensively clean up any glimpse saved before this fix with a dead blob: mediaUrl baked
          // in (see the blob: guard in collectUserState)
          myGlimpses = myGlimpses.map(g => {
            const { uploading, uploadPct, ...rest } = g;
            // A glimpse that was still uploading/saving when the app was closed or the person signed
            // out never finished
            if (uploading) { rest.failed = true; rest.failReason = rest.failReason || 'upload was interrupted'; }
            return (rest.mediaUrl && rest.mediaUrl.indexOf('blob:') === 0) ? { ...rest, mediaUrl: undefined } : rest;
          });
          // Put the still-uploading glimpses back exactly as they are in memory (spinner, progress,
          // local preview)
          if (liveUploadingGlimpses.length) {
            liveUploadingGlimpses.forEach(live => {
              const i = myGlimpses.findIndex(g => g.id === live.id);
              if (i >= 0) myGlimpses[i] = live; else myGlimpses.push(live);
            });
            myGlimpses.sort((a, b) => (b.id || 0) - (a.id || 0));
          }
          // Drop any glimpse older than 24h right here, before anything reads myGlimpses
          if (typeof purgeExpiredGlimpses === 'function') purgeExpiredGlimpses();
          if (typeof syncMyGlimpsesViewedFromStorage === 'function') syncMyGlimpsesViewedFromStorage();
          if (typeof refreshStoryStrip === 'function') refreshStoryStrip();
          blockedAccounts = Array.isArray(d.blockedAccounts) ? d.blockedAccounts : [];
          quizFriends = Array.isArray(d.quizFriends) ? d.quizFriends : [];
          if (typeof feedPosts !== 'undefined') feedPosts = Array.isArray(d.feedPosts) ? d.feedPosts : [];
          if (typeof reportedPosts !== 'undefined') reportedPosts = new Set(Array.isArray(d.reportedPosts) ? d.reportedPosts : []);
          if (typeof deletedPostIds !== 'undefined') deletedPostIds = new Set(Array.isArray(d.deletedPostIds) ? d.deletedPostIds : []);
          if (typeof notifData !== 'undefined') {
            // Notifications that arrived live in this visit, before the saved list finished loading, must survive
            // the replace below (otherwise a fresh message alert can vanish a moment after it appears).
            const liveBootAt = Date.now() - ((window.performance && performance.now && performance.now()) || 0);
            const liveKept = notifData.filter(n => n && n.createdAt && n.createdAt >= liveBootAt);
            notifData.length = 0;
            // One-time clean-out of old test notifications (e.g. leftover "Application update"
            // entries)
            if (d.notifPurgeV1) { if (Array.isArray(d.notifications)) notifData.push(...d.notifications); }
            liveKept.forEach(n => { if (!notifData.some(x => x && x.id === n.id)) notifData.unshift(n); });
            notifData.sort((x, y) => ((y && y.pinned) ? 1 : 0) - ((x && x.pinned) ? 1 : 0));
            if (typeof applyNotifReadLocal === 'function') applyNotifReadLocal();
            else if (typeof queueSaveUserState === 'function') setTimeout(queueSaveUserState, 0);
          }
          if (Array.isArray(d.dismissedNoticeIds)) {
            d.dismissedNoticeIds.forEach(id => { if (dismissedNoticeIds.indexOf(String(id)) === -1) dismissedNoticeIds.push(String(id)); });
            try { localStorage.setItem(dismissedNoticeStorageKey(), JSON.stringify(dismissedNoticeIds)); } catch (e) {}
          }
          (function(){
            const bar = document.getElementById('app-notice-banner');
            if (bar && isNoticeDismissed(bar.getAttribute('data-notice-id'))) bar.remove();
          })();
          if (typeof primaryConvos !== 'undefined') { primaryConvos.length = 0; if (Array.isArray(d.primaryConvos)) primaryConvos.push(...d.primaryConvos); }
          if (typeof requestConvos !== 'undefined') { requestConvos.length = 0; if (Array.isArray(d.requestConvos)) requestConvos.push(...d.requestConvos); }
          if (typeof sentRequestConvos !== 'undefined') { sentRequestConvos.length = 0; if (Array.isArray(d.sentRequestConvos)) sentRequestConvos.push(...d.sentRequestConvos); }
          if (typeof collabConvos !== 'undefined') { collabConvos.length = 0; if (Array.isArray(d.collabConvos)) collabConvos.push(...d.collabConvos); }
          if (typeof convoMeta !== 'undefined') {
            Object.keys(convoMeta).forEach(k => delete convoMeta[k]);
            if (d.convoMeta && typeof d.convoMeta === 'object') Object.assign(convoMeta, d.convoMeta);
          }
          if (typeof favoriteConvos !== 'undefined') favoriteConvos = new Set(Array.isArray(d.favoriteConvos) ? d.favoriteConvos : []);
          if (typeof mutedConvoNotifs !== 'undefined') mutedConvoNotifs = new Set(Array.isArray(d.mutedConvoNotifs) ? d.mutedConvoNotifs : []);
          if (typeof reportedConvos !== 'undefined') reportedConvos = new Set(Array.isArray(d.reportedConvos) ? d.reportedConvos : []);
          if (typeof deletedForMeMessageIds !== 'undefined') deletedForMeMessageIds = new Set(Array.isArray(d.deletedForMeMessageIds) ? d.deletedForMeMessageIds : []);
          if (typeof discoverPeople !== 'undefined') {
            // Reset every person's connected flag before re-applying this account's connections, so a
            // person the *previous* account had connected with doesn't still show as connected here
            const connectedIds = new Set(Array.isArray(d.discoverConnectedIds) ? d.discoverConnectedIds : []);
            discoverPeople.forEach(p => { p.connected = connectedIds.has(p.id); });
          }
          conversationMessages = (d.conversationMessages && typeof d.conversationMessages === 'object') ? d.conversationMessages : {};
          if (typeof aiChatSessions !== 'undefined') aiChatSessions = Array.isArray(d.aiChatSessions) ? d.aiChatSessions : [];
          if (typeof aiChatSessionIdCounter !== 'undefined') aiChatSessionIdCounter = (typeof d.aiChatSessionIdCounter === 'number') ? d.aiChatSessionIdCounter : 0;
          appPrefs = (d.appPrefs && typeof d.appPrefs === 'object') ? Object.assign({ theme: 'light', accountPrivacy: 'Private', notifReminders: true, notifMessages: true, notifEmail: false }, d.appPrefs) : { theme: 'light', accountPrivacy: 'Private', notifReminders: true, notifMessages: true, notifEmail: false };
          // Theme is a per-device choice made on this phone: an older saved copy from the server must
          // never flip it back (this is what switched dark mode to light by itself)
          try { appPrefs.theme = (typeof stitchResolveTheme === 'function') ? stitchResolveTheme() : appPrefs.theme; } catch (e) {}
          try { if (typeof syncNotifPrefsToWorker === 'function') syncNotifPrefsToWorker(); } catch (e) {}
          if (typeof contentInterestAuthorIds !== 'undefined') contentInterestAuthorIds = Array.isArray(d.contentInterestAuthorIds) ? d.contentInterestAuthorIds : [];
          if (typeof contentInterestTerms !== 'undefined') contentInterestTerms = Array.isArray(d.contentInterestTerms) ? d.contentInterestTerms : [];
          if (typeof callNotes !== 'undefined') callNotes = (d.callNotes && typeof d.callNotes === 'object') ? d.callNotes : {};
          if (typeof document !== 'undefined' && document.body) {
            document.body.classList.toggle('dark-mode', appPrefs.theme === 'dark');
            if (document.documentElement) document.documentElement.classList.toggle('dark-mode', appPrefs.theme === 'dark');
          }
          if (typeof applyThemeColorMeta === 'function') applyThemeColorMeta();
          const me = (typeof leaderboard !== 'undefined' && leaderboard) ? leaderboard.find(p => p.me) : null;
          if (me) me.pts = userPoints;
          if (typeof leaderboard !== 'undefined' && leaderboard) leaderboard.sort((a, b) => b.pts - a.pts);
        }

        function queueSaveUserState(){
          localStateVersion++;
          try { if (typeof persistNotifReadLocal === 'function') persistNotifReadLocal(); } catch (e) {}
          // Keep the on-device profile snapshot current right away, not only after a successful
          // server save
          try { if (_cachedAuthUser && typeof saveProfileCacheSnapshot === 'function') saveProfileCacheSnapshot(_cachedAuthUser.id); } catch (e) {}
          if (userStateSaveTimer) clearTimeout(userStateSaveTimer);
          userStateSaveTimer = setTimeout(saveUserStateNow, 800);
        }

        async function saveUserStateNow(){
          if (userStateSaveTimer) { clearTimeout(userStateSaveTimer); userStateSaveTimer = null; }
          if (userStateSaveInFlight) { userStateSaveQueuedAgain = true; return; }
          const sb = getSupabaseClient();
          if (!sb) return;
          userStateSaveInFlight = true;
          try {
            const user = await getCachedAuthUser();
            if (!user) return;
            // SAFETY: if this account's saved data has NOT been loaded yet in this session (offline at
            // login, slow network, etc.), memory holds blanks
            if (userStateLoadedForUserId !== user.id) {
              // SECURITY: memory still belongs to a DIFFERENT account -> never upload it. Load this
              // account's own saved data first (which also resets memory to defaults).
              if (userStateLoadedForUserId) {
                if (typeof scheduleUserStateRetry === 'function') scheduleUserStateRetry();
                return;
              }
              let safeToSave = false;
              try {
                const { data: existing, error: existErr } = await sb.from(USER_STATE_TABLE).select('user_id').eq('user_id', user.id).maybeSingle();
                safeToSave = !existErr && !existing;
              } catch (e) { safeToSave = false; }
              if (!safeToSave) {
                if (typeof scheduleUserStateRetry === 'function') scheduleUserStateRetry();
                return;
              }
            }
            // Send only the top-level keys that changed since the last successful save (a like used to
            // re-upload the entire state)
            if (userStateSavedSigsFor !== user.id) { userStateSavedSigs = null; userStateSavedSigsFor = user.id; }
            const fullState = collectUserState();
            const nextSigs = {};
            const patch = {};
            Object.keys(fullState).forEach(k => {
              if (fullState[k] === undefined) return;
              const sig = JSON.stringify(fullState[k]);
              nextSigs[k] = sig;
              if (!userStateSavedSigs || userStateSavedSigs[k] !== sig) patch[k] = fullState[k];
            });
            if (userStateSavedSigs && !Object.keys(patch).length) return;
            let saveErr = null;
            let usedPatch = false;
            if (userStateSavedSigs) {
              const { error: patchErr } = await sb.rpc('patch_user_state', { patch });
              if (!patchErr) usedPatch = true;
              else console.warn('Partial save failed, falling back to a full save:', patchErr);
            }
            if (!usedPatch) {
              const res = await sb.from(USER_STATE_TABLE).upsert({
                user_id: user.id,
                data: fullState,
                updated_at: new Date().toISOString(),
              }, { onConflict: 'user_id' });
              saveErr = res.error;
            }
            if (!saveErr) userStateSavedSigs = Object.assign({}, userStateSavedSigs || {}, nextSigs);
            if (saveErr) { console.warn('Saving account data failed (will retry):', saveErr); if (typeof scheduleUserStateRetry === 'function') scheduleUserStateRetry(); return; }
            // Every successful save is also this account's latest known-good name/username/photo, so
            // refresh the local profile cache used to paint instantly on the next login (see
            if (typeof saveProfileCacheSnapshot === 'function') saveProfileCacheSnapshot(user.id);
          } catch (e) {
            console.warn('Saving account data failed (will retry on next change):', e);
          } finally {
            userStateSaveInFlight = false;
            if (userStateSaveQueuedAgain) { userStateSaveQueuedAgain = false; queueSaveUserState(); }
          }
        }

        async function ensureUserStateLoaded(forceForNewLogin){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const user = await getCachedAuthUser();
            if (!user) { scheduleUserStateRetry(); return; }
            if (!forceForNewLogin && userStateLoadedForUserId === user.id) return;
            // Paint this account's last-known-good name/username/photo immediately, before the network
            // round-trip below even starts
            if (userStateLoadedForUserId !== user.id && typeof hydrateProfileFromCache === 'function' && hydrateProfileFromCache(user.id)) {
              if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
              if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
            }
            const versionBeforeFetch = localStateVersion;
            const { data, error } = await sb.from(USER_STATE_TABLE).select('data').eq('user_id', user.id).maybeSingle();
            if (error) {
              // A network hiccup (poor connection, timeout, etc.) surfaces here as an `error` object
              // rather than a thrown exception on some clients, and used to be treated identically to
              console.warn('Loading account data failed (will retry):', error);
              // Don't leave the profile blank while account data is unavailable: the public profile row
              // is a separate copy of name/username/photo/bio
              try { await restoreProfileFromPublicRow(user.id, false); } catch (e2) {}
              scheduleUserStateRetry();
              return;
            }
            userStateLoadedForUserId = user.id;
            const localChangedDuringLoad = localStateVersion !== versionBeforeFetch;
            userStateRetryCount = 0;
            applyUserState((data && data.data) ? data.data : {}, localChangedDuringLoad);
            // Last line of defence: if name/username are STILL empty (fresh device, no local cache,
            // server copy lost them), restore them from the public profile row
            await restoreProfileFromPublicRow(user.id, true);
            // Refresh the local cache with whatever the server just confirmed as current
            if (typeof saveProfileCacheSnapshot === 'function') saveProfileCacheSnapshot(user.id);
            // Publish this account's name/photo to the shared profile table on every login, so other
            // people (Discover, connection requests, admin) always see the real name
            if (typeof syncPublicProfile === 'function') { syncPublicProfile().catch(() => {}); }
            if (typeof startProfileAutoLoad === 'function') startProfileAutoLoad();
          } catch (e) { scheduleUserStateRetry(); }
        }

        let userStateRetryCount = 0;
        let userStateRetryTimer = null;
        // Loading/saving account data failed (usually no internet)
        function scheduleUserStateRetry(){
          const profileStillEmpty = typeof profileData !== 'undefined' && !(profileData.name || '').trim() && !(profileData.username || '').trim();
          if (userStateRetryTimer || (userStateRetryCount >= 8 && !profileStillEmpty)) return;
          userStateRetryCount++;
          userStateRetryTimer = setTimeout(async () => {
            userStateRetryTimer = null;
            try {
              const user = await getCachedAuthUser();
              if (!user) return;
              if (userStateLoadedForUserId !== user.id) await ensureUserStateLoaded(true);
              else await saveUserStateNow();
              if (typeof restoreProfileFromPublicRow === 'function') await restoreProfileFromPublicRow(user.id, false);
              if (typeof loadRemotePosts === 'function' && typeof remotePostsLoaded !== 'undefined' && !remotePostsLoaded) loadRemotePosts();
            } catch (e) {}
            if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
            if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
          }, profileStillEmpty ? Math.min(5000, 1500 * userStateRetryCount) : Math.min(30000, 3000 * userStateRetryCount));
        }
        window.addEventListener('online', () => { userStateRetryCount = 0; scheduleUserStateRetry(); });
        // Used by the profile screen's Retry button / when the Profile tab opens with nothing
        // loaded
        let lastProfileReloadAt = 0;
        async function reloadProfileNow(force){
          if (!force && Date.now() - lastProfileReloadAt < 4000) return;
          lastProfileReloadAt = Date.now();
          userStateRetryCount = 0;
          try {
            const user = await getCachedAuthUser();
            if (!user) { scheduleUserStateRetry(); return; }
            if (userStateLoadedForUserId !== user.id) await ensureUserStateLoaded(true);
            await restoreProfileFromPublicRow(user.id, false);
            if (typeof loadRemotePosts === 'function') loadRemotePosts();
          } catch (e) { scheduleUserStateRetry(); }
          if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
          if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
        }
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return;
          if (typeof profileData !== 'undefined' && !(profileData.name || '').trim() && !(profileData.username || '').trim()) reloadProfileNow(false);
        });

        async function restoreProfileFromPublicRow(userId, force){
          try {
            if (!force && (profileData.name || '').trim() && (profileData.username || '').trim() && profileData.photo) return;
            const sb = getSupabaseClient();
            if (!sb || !userId) return;
            // select('*') on purpose: naming columns explicitly made the WHOLE query fail (and the
            // profile never load) whenever any one of them didn't exist on this table's schema
            const { data: row } = await sb.from('public_profiles').select('*').eq('user_id', userId).maybeSingle();
            if (!row) return;
            // The public profile is written (and awaited) every time the person saves an edit, so it
            // is the most reliable copy
            const rowTime = row.updated_at ? new Date(row.updated_at).getTime() : 0;
            const localTime = Number(profileData.updatedAt) || 0;
            let changed = false;
            if (force && rowTime && rowTime > localTime && (row.name || row.username)) {
              if (row.name) profileData.name = row.name;
              if (row.username) profileData.username = row.username;
              profileData.pronouns = row.pronouns || '';
              profileData.bio = row.bio || '';
              if (row.photo) { profileData.photo = row.photo; profileData.photoCleared = false; }
              else if (profileData.photoCleared) profileData.photo = null;
              if (Array.isArray(row.links)) profileData.links = row.links;
              profileData.updatedAt = rowTime;
              changed = true;
            } else {
              if (!(profileData.name || '').trim() && row.name) { profileData.name = row.name; changed = true; }
              if (!(profileData.username || '').trim() && row.username) { profileData.username = row.username; changed = true; }
              if (!(profileData.pronouns || '').trim() && row.pronouns) profileData.pronouns = row.pronouns;
              if (!(profileData.bio || '').trim() && row.bio) profileData.bio = row.bio;
              if (!profileData.photo && row.photo && !profileData.photoCleared) { profileData.photo = row.photo; changed = true; }
              if ((!Array.isArray(profileData.links) || !profileData.links.length) && Array.isArray(row.links) && row.links.length) profileData.links = row.links;
            }
            if (typeof saveProfileCacheSnapshot === 'function') saveProfileCacheSnapshot(userId);
            if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
            if (changed && typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
            if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
            if (changed && typeof currentTab !== 'undefined' && currentTab === 0 && typeof patchFeedInPlace === 'function') patchFeedInPlace();
            if (changed && typeof queueSaveUserState === 'function') queueSaveUserState();
          } catch (e) {}
        }

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') saveUserStateNow();
        });
        window.addEventListener('beforeunload', () => { saveUserStateNow(); });

        const LECTURE_STORAGE_BUCKET = 'lecture-files';

        async function uploadLectureFileToStorage(file, lectureId, attachmentId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            // Storage keys can't hold spaces, quotes or ampersands (escapeHtml made names like
            // "Week 1 & 2.pdf" invalid, so the upload failed and students never got the slides)
            const safeName = String(file.name || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-120);
            const path = `${lectureId}/${attachmentId}-${safeName}`;
            const ext = safeName.split('.').pop().toLowerCase();
            const mime = ext === 'pdf' ? 'application/pdf'
              : ext === 'pptx' ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
              : (file.type || 'application/octet-stream');
            const { error } = await sb.storage.from(LECTURE_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: mime });
            if (error) { console.warn('Lecture file upload failed:', error.message); return null; }
            const { data } = sb.storage.from(LECTURE_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('Lecture file upload failed:', err);
            return null;
          }
        }

        const RESOURCE_STORAGE_BUCKET = 'resource-files';

        // Some phones report an empty type for .docx/.pptx; the bucket only accepts these three types
        function resourceMimeType(file){
          const ext = String((file && file.name) || '').split('.').pop().toLowerCase();
          const byExt = {
            pdf: 'application/pdf',
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          };
          return byExt[ext] || file.type || 'application/octet-stream';
        }

        async function uploadResourceFileToStorage(file, resourceId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            // Storage keys can't safely hold quotes, ampersands or spaces, so use a clean file name
            // (escapeHtml turned names like "Tom's notes & slides.pdf" into invalid keys)
            const user = await getCachedAuthUser();
            const safeName = String(file.name || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-120);
            const path = `${user ? user.id + '/' : ''}${resourceId}-${safeName}`;
            const { error } = await sb.storage.from(RESOURCE_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: resourceMimeType(file) });
            if (error) { console.warn('Resource file upload failed:', error.message); return null; }
            const { data } = sb.storage.from(RESOURCE_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('Resource file upload failed:', err);
            return null;
          }
        }

        const PROFILE_PHOTO_STORAGE_BUCKET = 'profile-photos';

        async function uploadProfilePhotoToStorage(blob){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            // First choice: the stable per-user path (overwrites the old photo)
            const stamp = Date.now();
            const candidates = [
              { path: `${user.id}.jpg`, upsert: true },
              { path: `${user.id}/${stamp}.jpg`, upsert: false },
              { path: `${user.id}-${stamp}.jpg`, upsert: false },
            ];
            for (const c of candidates) {
              const { error } = await sb.storage.from(PROFILE_PHOTO_STORAGE_BUCKET).upload(c.path, blob, { upsert: c.upsert, contentType: 'image/jpeg', cacheControl: '3600' });
              if (error) { console.warn('Profile photo upload failed for', c.path, ':', error.message); continue; }
              const { data } = sb.storage.from(PROFILE_PHOTO_STORAGE_BUCKET).getPublicUrl(c.path);
              if (data && data.publicUrl) return `${data.publicUrl}?t=${stamp}`;
            }
            return null;
          } catch (err) {
            console.warn('Profile photo upload failed:', err);
            return null;
          }
        }

        async function deleteProfilePhotoFromStorage(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            // Never delete the stored file while the person still has a picture set: new uploads reuse
            // the same path, so deleting here would destroy the photo they just saved
            if (profileData && profileData.photo && !profileData.photoCleared) return;
            const user = await getCachedAuthUser();
            if (!user) return;
            await sb.storage.from(PROFILE_PHOTO_STORAGE_BUCKET).remove([`${user.id}.jpg`]);
          } catch (err) { console.warn('Profile photo delete failed:', err); }
        }

        const RESUME_STORAGE_BUCKET = 'resume-files';

        async function uploadResumeFileToStorage(file){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const ext = ((file.name || '').split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
            const path = `${user.id}.${ext}`;
            const { error } = await sb.storage.from(RESUME_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
            if (error) { console.warn('Resume upload failed:', error.message); return null; }
            const { data } = sb.storage.from(RESUME_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('Resume upload failed:', err);
            return null;
          }
        }

        async function deleteResumeFileFromStorage(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const user = await getCachedAuthUser();
            if (!user) return;
            await sb.storage.from(RESUME_STORAGE_BUCKET).remove(['pdf', 'doc', 'docx'].map(ext => `${user.id}.${ext}`));
          } catch (err) { console.warn('Resume delete failed:', err); }
        }

        // ---- Opportunity application documents ----
        const APPLICATION_DOCUMENT_STORAGE_BUCKET = 'application-documents';
        async function uploadApplicationDocumentToStorage(file, jobId, applicantId, docId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          const safeName = String(file.name).replace(/[^A-Za-z0-9._-]/g, '_');
          const path = `${jobId}/${applicantId}/${docId}-${safeName}`;
          // Retry once (flaky mobile connections), refreshing the session first in case it expired.
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const { error } = await sb.storage.from(APPLICATION_DOCUMENT_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
              if (!error) {
                const { data } = sb.storage.from(APPLICATION_DOCUMENT_STORAGE_BUCKET).getPublicUrl(path);
                return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
              }
              console.warn('Application document upload failed (run supabase-application-documents.sql if the bucket/policies are missing):', error.message);
              if (attempt === 0) { try { await sb.auth.refreshSession(); } catch (e) {} }
            } catch (err) {
              console.warn('Application document upload failed:', err);
            }
          }
          return null;
        }
        // Turns a stored document URL into a short-lived signed URL, so files open even when the
        // bucket is private
        async function getApplicationDocumentSignedUrl(url){
          try {
            const sb = getSupabaseClient();
            if (!sb || !url) return null;
            const m = String(url).match(/\/object\/(?:public|sign)\/application-documents\/([^?]+)/);
            if (!m) return null;
            const { data, error } = await sb.storage.from(APPLICATION_DOCUMENT_STORAGE_BUCKET).createSignedUrl(decodeURIComponent(m[1]), 3600);
            return (!error && data && data.signedUrl) ? data.signedUrl : null;
          } catch (e) { return null; }
        }

        // ---- Poster application verification uploads ----
        const POSTER_PHOTO_STORAGE_BUCKET = 'poster-photos';
        async function uploadPosterPhotoToStorage(blob){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const path = `${user.id}.jpg`;
            const { error } = await sb.storage.from(POSTER_PHOTO_STORAGE_BUCKET).upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
            if (error) { console.warn('Passport photo upload failed:', error.message); return null; }
            const { data } = sb.storage.from(POSTER_PHOTO_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('Passport photo upload failed:', err);
            return null;
          }
        }

        const POSTER_ID_STORAGE_BUCKET = 'poster-id-documents';
        // `side` ('front' or 'back') keeps the two sides of an ID in separate storage paths.
        // Leave it off for the old single-file behavior.
        async function uploadPosterIdDocumentToStorage(file, side){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const ext = ((file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
            const suffix = side ? `-${side}` : '';
            const path = `${user.id}${suffix}.${ext}`;
            const { error } = await sb.storage.from(POSTER_ID_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
            if (error) { console.warn('ID document upload failed:', error.message); return null; }
            const { data } = sb.storage.from(POSTER_ID_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('ID document upload failed:', err);
            return null;
          }
        }

        // A separate bucket for proof-of-residence documents (utility bill, bank statement,
        // tenancy agreement, etc.)
        const POSTER_SELFIE_STORAGE_BUCKET = 'poster-selfies';
        async function uploadPosterSelfieToStorage(file){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const ext = ((file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
            const path = `${user.id}.${ext}`;
            const { error } = await sb.storage.from(POSTER_SELFIE_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'image/jpeg' });
            if (error) { console.warn('Selfie upload failed:', error.message); return null; }
            const { data } = sb.storage.from(POSTER_SELFIE_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('Selfie upload failed:', err);
            return null;
          }
        }

        const POSTER_PROOF_OF_RESIDENCE_STORAGE_BUCKET = 'poster-proof-of-residence';
        async function uploadPosterProofOfResidenceToStorage(file){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const ext = ((file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
            const path = `${user.id}.${ext}`;
            const { error } = await sb.storage.from(POSTER_PROOF_OF_RESIDENCE_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
            if (error) { console.warn('Proof of residence upload failed:', error.message); return null; }
            const { data } = sb.storage.from(POSTER_PROOF_OF_RESIDENCE_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('Proof of residence upload failed:', err);
            return null;
          }
        }

        const POSTER_BIZDOC_STORAGE_BUCKET = 'poster-business-documents';
        async function uploadPosterBusinessDocumentToStorage(file){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const user = await getCachedAuthUser();
            if (!user) return null;
            const ext = ((file.name || '').split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
            const path = `${user.id}.${ext}`;
            const { error } = await sb.storage.from(POSTER_BIZDOC_STORAGE_BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
            if (error) { console.warn('Business document upload failed:', error.message); return null; }
            const { data } = sb.storage.from(POSTER_BIZDOC_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) ? `${data.publicUrl}?t=${Date.now()}` : null;
          } catch (err) {
            console.warn('Business document upload failed:', err);
            return null;
          }
        }

        const CLASSWORK_STORAGE_BUCKET = 'classwork-files';

        async function uploadClassworkFileToStorage(file, attachmentId){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const path = `${attachmentId}-${escapeHtml(file.name)}`;
            const { error } = await sb.storage.from(CLASSWORK_STORAGE_BUCKET).upload(path, file, { upsert: true });
            if (error) { console.warn('Tasks file upload failed:', error.message); return null; }
            const { data } = sb.storage.from(CLASSWORK_STORAGE_BUCKET).getPublicUrl(path);
            return (data && data.publicUrl) || null;
          } catch (err) {
            console.warn('Tasks file upload failed:', err);
            return null;
          }
        }

        // The classwork-files bucket is private
        const __cwSignedCache = new Map();
        function classworkPathFromUrl(url){
          if (typeof url !== 'string') return null;
          const m = url.match(/\/storage\/v1\/object\/(?:public|authenticated)\/classwork-files\/([^?#]+)/);
          if (!m) return null;
          try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
        }
        async function resolveClassworkUrl(url){
          const path = classworkPathFromUrl(url);
          if (!path) return url;
          const hit = __cwSignedCache.get(path);
          if (hit && hit.exp > Date.now()) return hit.url;
          const sb = getSupabaseClient();
          if (!sb) return url;
          try {
            const { data, error } = await sb.storage.from(CLASSWORK_STORAGE_BUCKET).createSignedUrl(path, 3600);
            if (error || !data || !data.signedUrl) return url;
            __cwSignedCache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
            return data.signedUrl;
          } catch (e) { return url; }
        }
        function openClassworkFile(url){
          const w = window.open('', '_blank');
          resolveClassworkUrl(url).then(u => {
            if (w && !w.closed) w.location.href = u; else window.open(u, '_blank');
          });
        }
        function openClassworkImage(originalUrl){
          resolveClassworkUrl(originalUrl).then(u => openConvoImageViewer(encodeURIComponent(u), true));
        }
        function hydrateClassworkMedia(root){
          (root || document).querySelectorAll('img[src*="/object/public/classwork-files/"], a[href*="/object/public/classwork-files/"]').forEach(el => {
            const attr = el.tagName === 'IMG' ? 'src' : 'href';
            const orig = el.getAttribute(attr);
            if (!orig || el.dataset.cwOrig === orig) return;
            el.dataset.cwOrig = orig;
            resolveClassworkUrl(orig).then(u => { if (u && u !== orig) el.setAttribute(attr, u); });
          });
        }
        (function(){
          let queued = false;
          const run = () => { queued = false; hydrateClassworkMedia(document); };
          const start = () => {
            new MutationObserver(() => { if (!queued) { queued = true; setTimeout(run, 250); } })
              .observe(document.body, { childList: true, subtree: true });
            run();
          };
          if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
        })();

        async function materializeRemoteLectureFile(remoteUrl){
          const res = await fetch(remoteUrl);
          if (!res.ok) throw new Error('Could not download shared file');
          const blob = await res.blob();
          return { file: blob, url: URL.createObjectURL(blob) };
        }
        const defaultAvatarImages = [
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCACgAKADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6moopaAEpaSloASiiigAoo/lRQAUUtJQAtFFFACUtFFABSUUtACUUUUALRmk7UUAFFFFABRRRQAUppKWgApKKUUAH0oxTXdY0LuwVVGSScAVi33iQLlLRA3/TR+n4CsqtaFNXkzWlQnVdoI3MUcVxVxqV5cH95cSH2BwPyFQxiaUnaHbHvXE8xV9Inessdrykd3iiuLia/hbMTTKfZqv2niO4hIW5USr6jhh/jVwx8HpJWM55fNK8GmdLQagtL23vYvMgkDDuO4+oqcV3Rakro4JRcXZhRijpRmmIKDRQaAE6UtJR2oAKWgUUAFGKKOgoAjnnitonmnlSKNBlndgFUepJ6Vys/wAWPBltexWba3E80rBFEcbupJOOoGOtec/GHxTd3/iF9EjkYWNkF3oDxJKRkk+uAQB+NeYXLqde0rHH76P/ANGCueVazsj73KOD6dfDqtiZtOSukrbWur3TPpXWdRkvpigJWFD8q+vuazwayfFvie28MwJLNG80k8jJFEhALY5Jyew/rXPw/EmOWMSf2ay57Gdcj9K8aUalV8+5jhMqrzoqVKHu/I7fpVq0ukhVldSQecivP4fihYC6SG6s5YI2IBmEqsqZ9Riu13VDjKm9SMXgatG0a0bX2Lr6hGD8qvVF2aR2c8bjnFc14g8c2eiaidPW3kurhFVpArhRHnkA5745qmfiPAF/48drdx9pU/0puFSSvY2o5RiHFThDR+a/zO1s55bO4WaF9rDr6EehrQvfif4W0m9jsNS1IWt4yqxiaJ2256cgYrg/D/jm213Uf7PNvJbTMGMW5wwkxyQMe3Ned/Ezf/wsBQx/5ZQ/+gmurCTnTk4M2w/D0cXivYYtOLUb6Wv+qsfT+l6xp+t2wudOvILuE8b4mDAH0PofrVzpXzH4T8S3HhHVYr+3dtmQs8QPEsfcH37g9jX0xBOlxEksZDI6hlPqCMivUpVOdHzufZI8tqLld4S2fp0ZJRRSVqeCFLSUZoAWikpaAD3NebfED4rS+HNTbSNKtIZ7mMAzSzE7EJGQoA6nGCeeM16QQSCPWvm74yaJrnh3xbe6pHbST6ZqDiZJthZUbaAyEj7pyO/UVnU5re6fScLYPDYrGcmJs9NE9LvT/g6GRrOr3Gs6nc6ldLGJrl97rGCFBwBxn6VzDX6XHiKx2YKRzxLkdzvGarXer3VwhSQiJccqo25rmr977UtUtND0SOSXULqRY0WI/OXb7qg9vUnsKxpUJTdj9QzHFUMqwbr1NElZJdeiS/rY9/8AiXrfgfUETT9c8QWlpd20pZVjlzLGTwQQoOO3Brz4D4bD/mc5fzP/AMRXo/gX9k/w3p9gk/iya41fUZBvljimaKBGPUDHzP8A7xPPpVH4m/sy+FV0wzeFpbrTNWY7ba1aZporlv7pDZZf94HA7g0nhqFGF6lRpLrpY/J6PFGPw0OSi0o9jg4bj4aW17DK/ixriNHDFJA+04PfCV6ZH8Z/AGMnxJbf9+pP/ia+TtQ0+80m+uLC+gkt7u2kaGaKQYZHU4INQFyB1Ndcsopz1lJv7v8AI4cXxTjMQ17WzsfQnjDxP8M/E2qfb/8AhJxBOyBHaJXG/HAyCnXFYy/8K2wCfGc+f91v/iK8R3c8k1778Fv2cf8AhM9Lh8ReKZ7m10y4G61tIDsluE/vs38KHsByevAxSeW06a1m/wAP8jrw/GGZRiqdNqyNDwTrPw70bXVuLfxTbTXOxkje6l2BCRg4yoGT05NZ3xSuS3jP7RG6uvkQOjKchht4II6ivVtW/Zd+Gk9g6x2N5pzqpP2mK9clfchyVP4ivm7xf4a1T4Y65DaTyzXei3W77HdMhVZo1OCQD91lJ5Xpzkda5FhqaqpRn7zT0fVHtZPxVJY9Vcfs1a66evl6HcLJHcQK6NuVxXpvhX4y3mn/AGOx1Sxt3sYkSEzQ7hIigAbiCcH3HFeE2t3PbcxS4B5xnINb+jW/iDxRdx6Xpli0k0x2GRYzhAerMeigDvSUZRfun6JmmWYbEUf9qS5V1btbzPsFJElRXQhlYAgjoQe9OqtptoLCwtrRX3iCJIg3rtUDP6VZNdp+FSSTajsJRRS0EhRRRQBW1HULbS7V7q7lEUSdSecn0A7n2rlW+JulOWT7HeMvTJVRn8CayPivfXNtf6VE2RZOkhJH9/I5/AfzrjPtFrK6RpOjO5CqoPJJry8Vi6kJ8sOh9ZleSUauHVard83bprY8E/aX1iHVvirfXVskkUTW1sApwOie1dP+yBZ2WofEp5ZsGax02WWEN13syoSPorH867PxR+z1pfjPWZNWvtZvreeSNEMcEaFRtGOp5rze+0q+/Zr+KGla3YG41HS2ThpAFM8ZG2aI44DDgj/gJrqw2MjNct9Wjwcfg3Tm2vhT0PtbVtUi0i3DlWllc7YYE+9I3oP8azQF0iJ9Z1lxJeuMKi9I/SNPf1NYng3xn4c8SaP/AMJXb6xb6nJIuAkR+e2z/wAstnVW9c/y5riviD8SbDSVk1LW7yO2jQHyrcNlz/sovUk+v9K+azTM5U5J8t6j+CG9v70l37Lp97PLlKx4X+0HKtx8SLm98qOKS7t4ppFjGBuwVz7nCjnvXm2Qan8V+OJ/Fmv3mrXUO1p3+RA3EaAYVfwH65rH/tYA/wCqP/fVfZ5bOdPC04YiV5pK/r1OWdGbd7GxYW8N1fW0EzbY5Zo43PopYA/oTX6QW0VvptkscYSG2t4wijoqIowPwAFfmP8A2quc+U34NX2L8GfjNp/xV0600XXtQtbG/solSa1eXY2oso4cE4BGBkqOc+1Rj67UU6S5ntb9X2Xf/M3oRlBWaPVysviqUSuWi0eM5Cng3RHc+i14j+1Nr9lqfgyOK2hi8uwvojFLt5YkMpC+i4/PFekeN/GaJbPa2csdtp0QxLcMRGrAdgTjC/z+lfLfxM8ZSfE/XNO8J+GIzeRLPxIoIFxMRjI9EUZ5+p6V8bhcbUq42MMK7pO9SfTT7K7Lol/wW71nLkWp5NFcN9qVstjeOAfev0QsviLpgt4wtjdqNi5wEHYe9eBwfsqeH40jeXxFqbSgKW2RRhS3fGecZrvtRVdLnW3llUKVyhPG4dK93E4/VeyZ9VlWVRrc0cQu1tfvPYdF8R6drisLWQrKgy0UgwwHr7j6VqZzXifhW8kHirS1s33l5grkdNhB3D8v5V7WAMDFdWErSqwvLc4c4y+ODqqMHo1cXrSUUV1HkgKWkooAy/Efh2z8Tac1ldhl53RyJ96NvUf4d688j+Fs/h68TU5tThuYYHyE8oqxzwD1xxmvV6g1C0F7ZS25ON68H0PauavQjUi3bU9PA5pXw69lGXuPdfn6HIW1xDBGVK8k9QKxfFvh3SPGunSaZq9kl1aOOQ3DK3ZlI5Vh6irzM0TtFIpDqcEHqDSiRR1yK8Lna07Hsuknrvc8B1T9lia2u2n8PeLHtoyflW5iYSKPTfGefyFZUv7KviC7kLzeKtPkc/xPHKxP4mvpXIbpQTtBwK3WMqp3ucjy+i+h8V6/8I73QdXu9Nl1S0le2kMbOqMAx9s1nj4d3Tf8v1v/AN8tX0R4p8N6tqXijUpo9BuZ4ZJiyzJFkMMDmsw+DdVi5Hh+7/78V6McX7qufbYfh3JpUoOa1aV/f629Tw1fh1dA839uP+ANXoOmfsuazqOmWeoxeJNNRbmFZlUwyZXIzj612i+EtVZf+Reu8/8AXAV634dhlt9C0+CaJonjt0Ro2GChA6YrCvjJJLkZ5ed5JltGnF4Za3196/6nglv+y5rl1IkWpeMIGth1CRSyEfQMQK9X8BfCXw78OUMmmwvc3zjbLe3ODIy/3RjhV9h17k12xWmtIq8GuKeInNcreh4NHCUqb5orUuG7geJlKHJGMYrF1TwlJ4s8q3triG3lgBffIpYFTxjj3watbwTwDXTeFbB4YpLuUYM2AgP90d6vDRdWok1oaVKzwkfa03Z9DP8ABfw+tvC0jXc1wby+ZdokK7VjB6hR7+prr6PpSV7sIRgrRR89icVVxNR1KzuwHC4znFLUFoWMEZbrtXP5VPVHOJRmiigAzS4orkvGnxP8P+A7i1t9Ze7V7pGePybcyDCkA5I6dauFOU3ywV2OMXJ2Ru6hoVpqLeY4KS4x5idT9fWvOvGmqJ4S1OGyMUlyJYvN3ghcfMRjH4VI/wC0V4GVSfO1M8ZwLJif51xfiXx/onxFv49Q0J7mSC2j+zuZ4TEQ+S2MH2IrjzDAunD2k4WPoshjOeJVGrfls9DtdF1OHVIPPt2JXowIwVPoRWgWywUcknArjvAE225vYs4BjViPfNddJqOn6Tt1DVbmC1sYHVppp22oi5xkn6kV4tOClUUX1Z6GYw9hKfL0Wn3FhbOZgSFH50z7HMTgqPzp5+KvwyjP/I1+Hh/28rTh8VPhnJ08VeHz/wBvK17H9mUvP+vkfNf2rX8vx/zGNp8yIz7RhQSeewrjvCXxT8L+NtRl03RLuee5iiMzK9s8YCAgE5PHUiug8S/Gj4c6Nod7dQeIdKvJkhfy7e1kEksrlSAqge+Oegr54/ZnZT43v8INx0x84/66JUVctpxpSmr6F0s0qzqxhK2p9JSMVjJyBgdT2rmX8Z2y3a28MDzKzhPM3bQcnGRWv4j8xdDvWVtp8vGfqQK86jkjt3WaTO2Jg7YGeAcn9BXkwinufZZfhYVYOc9T3uz8K2kMgkmkecg8KRhfy71t4GMADArye2/aX+H90xEN1qjdz/oDgD8as/8ADRfgNeDdaj/4BPX1FLL5wX7uD+4+FqOvW96V2enUd6p6Lq9rr2k2mq2Rdra7iWaIuhUlT0yDyKu1DTTszmatoxFA2ggY9qKWikAlFFLQAda+d/2oTjVfDw/6YXH/AKGlfRAr54/ahIGq+Hs/88Lj/wBDSvRyr/eY/P8AI6cJ/ER4ktbnhbX10e8MEgQW9y43kDlX6Bv6Gs3SEWbVLSN1DI0oBU961/GtugitZljVZCzKWUYyMZxXvYyFOsvq81dSPpcJCcIPEwfwv7z1vwIS+pXhA/5Yj/0KpPjCssvw21yGNcu8SKo9T5i0nw0fzIzI33ntI2P1JFTfFmTZ4Gvx6vCP/Igr8yhFwrpdn+p6eLpRxeLVGWilZfJ2Plm08Ia1qDN5VqHx1/eL/jVHUtMvdGn+z3lvJBJjIDdx6g9DXq/gyPzL91OCuBx+dJ8WbKA6AtwyDzYpF2n6nB/nX0UMbL2ig1ucOd8GYXC4edTDzlzRTetmtPRI8dIJ6mvXP2Z3CeN9QGP+Ya//AKMSvJG5PHSvW/2aFA8cX5PX+zX/APRiVvj/APd5HwOXv/aI3PoLxODJoN6On7v+orxnxXq76PbCGIgzzggE87F7n+gr2TxQzf2Fe4/55/1FfO/jWV311kY5CRIB+PP9a8fIcNDEYlRnqlqfpNOvKjgpOG7dvwMjTtPkvrmOys0RS2cdlUDqTT9W0u40a48i52Esm9WQ8MK0/BZA16PP/PKT+VWfiCoe9tiP+eDf+hV+gOq1XVPpY8+GHi8K6vVP/I+svh6APAvh8Dgf2db/APoAroKwPAAx4H0AemnW/wD6LFb9fIVfjl6nyc/iYUUUfWsyQoxRS9DQAV87ftRDOq+Hv+uFx/6GlfRNfPP7UKH+0fDrnp5NwP8Ax5K9HKv95j8/yOnCfxUeO6ChOtWQH/PUf1rofHJ8uytOP+Wjf+g1y9pcyWdxFcREb42DLn1FXtb16XWljWWKONY8kKmTknvzX0U6cnVjNbI+ko4iEMNOm93/AMA9c+HGpLA9pERxNaKg+oAP+Ndh4s0Q+I/DOo6fFgyzQkxD1dTuUfiRj8a8z0RmtrOxnj+V4442U+4Ar1XStVhv7RLiE8Nwy90buK/LcQ3Gs5ef6nsY2nKm6eIp+X3o+c9Gu/7LvSZC0WflJPBQg9/5U/4iTtfeGLmUvvO+MAjp96vU/HHwrTxDcyapo80VveSHdLDJxHK394EfdY9+x9q80174X+Mm0+W1i0G7ncsuBEysp565zivSoVac5xm3Z3R7eY5jhsZl1ZxklPklo9722Xf5HjZynWvfP2Y/Dc6/2t4kmQrC6iygJH3yDucj2Hyj65rK8J/s46zqNzHP4nmj0uzUgtDE4knkHpx8qfUkn2r32w0+z0LTYNN023S2s7ZBHFGnRVH+ck9zW2Z4+Dh7Km73PyjKsuqe0VWorWKniy8SPSJos8ylYx785P8AKvnzxqmPEM5/2E/9Br1jxLq66jeCOFswQZAI6M3c/wBK8l8ZMW1+bP8AcT/0GteGFbFO/wDK/wA0fa4yg6WCSfWV/wAGR+EATryY/wCeUn8qveOT/plsD/zwP/oVV/Big66n/XKT+VWfHa4vrf8A64N/6Ea+wl/vS9Dmp/7jL1/yPrPwD/yJOg/9g63/APRYrerC8AjHgnQR/wBQ+3/9Fit2vlavxv1PjJ/EwopaSsyQpRRSUAKK+ff2o/8Aj68Oeuy5/wDQkr6C618+/tRf8fXhz/rnc/8AoSV6GV/7zH5/kzowv8RHhmaKTNL1B+lfVHrHq2msG0yz/wCuCf8AoIrQ03UrnSbnzYGBVvvxt91x7/41maMhNpYqOQY4xj8BW5e6LImXgy6/3O4/xr8nxH8SSfdn30XD2cYT2aOt07xNpt7GA0wtpe6SnA/BuhrQF7EORcREHuJB/jXluGRipBB7g0MinnA/KseTscM8ppt+7Ky+89Ju9b0+1BaW8iyP4VbcT+ArmdY8VyahE1vbI0MDcMx+84/oK5wfL0FW7WxnuyMJsT++3A/+vQklqa0svpUfelqVigHSvOvGXHiCbP8Acj/9Br1XULNbQxJHlsqSSepOa8r8aD/ioZ8/3I//AEGvo+GnfFP/AAv80cucy5sMmu6/UXwW3/E/j/65SfyrQ8eL/plt/wBcD/6EaoeDY864hH/PKT+VWvHUuL63Vv8Angf/AEI19fL/AHpeh5dP/cZev+R9Z+A/+RK0H/sH2/8A6LFbtYXgPnwVoJ/6h9v/AOixW7XytX436nxk/iZ//9k=',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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',
'data:image/jpeg;base64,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'
        ];

        // ---- On-screen keyboard height ----
        let __kbRestInnerH = window.innerHeight;
        let __kbLastReal = 0;
        if (navigator.virtualKeyboard) { try { navigator.virtualKeyboard.overlaysContent = true; } catch (e) {} }
        let __kbWasOpen = false;
        document.addEventListener('focusin', function(){ __kbWasOpen = false; });
        function getKeyboardInset(inputFocused){
          // Emoji panel docked where the keyboard was: the screen lifts by exactly the panel's height
          if (typeof emojiDockedHeight !== 'undefined' && emojiDockedHeight > 0) return emojiDockedHeight;
          const vv = window.visualViewport;
          let inset = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
          const vk = navigator.virtualKeyboard;
          if (vk && vk.boundingRect) inset = Math.max(inset, Math.round(vk.boundingRect.height || 0));
          if (inset > 50) { __kbLastReal = inset; __kbWasOpen = true; return inset; }
          // Keyboard was dismissed (back gesture) but the field kept focus: drop the focus
          // so the composer comes back down with it.
          if (inputFocused && __kbWasOpen) {
            __kbWasOpen = false;
            try { const ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } catch (e) {}
            return 0;
          }
          if (!inputFocused) { __kbRestInnerH = window.innerHeight; return 0; }
          // The page itself already shrank to make room -- nothing extra to add.
          if (window.innerHeight < __kbRestInnerH - 100) return 0;
          const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
          if (!touch) return 0;
          return __kbLastReal || Math.round(window.innerHeight * 0.45);
        }

        // ---- Keep any text box visible above the on-screen keyboard ----
        // The keyboard overlays the page, so a box low on the screen (or a fixed composer) ends up hidden
        // behind it. After the keyboard settles, if the focused box is covered it is lifted into view:
        // fixed bars/sheets slide up by exactly the overlap, boxes inside a scrolling page scroll into view.
        // Screens that already position themselves above the keyboard (chats, comment bars) are left
        // alone because their box is not covered. Flow buttons (Next/Continue) are not text boxes, so
        // they stay put and the keyboard still covers them.
        (function(){
          if (window.__kbLiftInit) return; window.__kbLiftInit = true;
          const vv = window.visualViewport, vk = navigator.virtualKeyboard;
          const NON_TEXT = /^(checkbox|radio|button|submit|reset|file|range|color|image|hidden)$/i;
          let active = null, lifted = null, padded = null, raf = 0, timers = [];
          function isField(el){
            if (!el || el.nodeType !== 1 || el.disabled || el.readOnly) return false;
            const t = el.tagName;
            if (t === 'TEXTAREA') return true;
            if (t === 'INPUT') return !NON_TEXT.test(el.type || 'text');
            return el.isContentEditable;
          }
          function inset(){
            let i = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
            if (vk && vk.boundingRect) i = Math.max(i, Math.round(vk.boundingRect.height || 0));
            return i;
          }
          function fixedTarget(el){
            let n = el, child = el;
            while (n && n !== document.body && n !== document.documentElement) {
              if (getComputedStyle(n).position === 'fixed') {
                const r = n.getBoundingClientRect();
                // a full-screen backdrop: lift only the panel inside it, not the whole screen
                if (r.height > window.innerHeight * 0.9 && r.width > window.innerWidth * 0.9) return child !== n && child !== el ? child : null;
                return n;
              }
              child = n; n = n.parentElement;
            }
            return null;
          }
          function scrollerOf(el){
            let p = el.parentElement;
            while (p && p !== document.body) {
              const oy = getComputedStyle(p).overflowY;
              if ((oy === 'auto' || oy === 'scroll') && (p.scrollHeight > p.clientHeight + 1 || p.clientHeight > window.innerHeight * 0.4)) return p;
              p = p.parentElement;
            }
            return null;
          }
          function reset(){
            if (lifted) { lifted.style.translate = ''; lifted._kbLift = 0; lifted = null; }
            if (padded) { padded.style.paddingBottom = padded._kbOrigInline || ''; padded._kbBase = null; padded = null; }
          }
          function place(){
            if (!active || !document.contains(active)) { active = null; reset(); return; }
            const ins = inset();
            if (ins < 80) { reset(); return; }
            const kbTop = window.innerHeight - ins, r = active.getBoundingClientRect();
            const t = fixedTarget(active);
            if (t) {
              const cur = t._kbLift || 0, tr = t.getBoundingClientRect();
              const bottom = (tr.height < window.innerHeight * 0.5 ? tr.bottom : r.bottom + 16) + cur;
              let want = Math.max(0, Math.round(bottom - (kbTop - 10)));
              want = Math.min(want, Math.max(0, Math.round(tr.top + cur - 8)));
              if (want !== cur) { t.style.translate = want ? '0 -' + want + 'px' : ''; t._kbLift = want; }
              lifted = want ? t : null;
              return;
            }
            const sc = scrollerOf(active);
            if (!sc) return;
            const need = Math.min(sc.getBoundingClientRect().bottom, window.innerHeight) - kbTop;
            if (need > 0) {
              if (padded !== sc) { reset(); padded = sc; sc._kbOrigInline = sc.style.paddingBottom; sc._kbBase = parseFloat(getComputedStyle(sc).paddingBottom) || 0; }
              sc.style.paddingBottom = (sc._kbBase + need + 24) + 'px';
            }
            const over = r.bottom - (kbTop - 16);
            if (over > 0) sc.scrollTop += over;
          }
          function sched(){ if (raf) return; raf = requestAnimationFrame(function(){ raf = 0; place(); }); }
          document.addEventListener('focusin', function(e){
            if (!isField(e.target)) return;
            if (active && active !== e.target) reset();
            active = e.target;
            timers.forEach(clearTimeout);
            timers = [60, 200, 400, 700].map(function(ms){ return setTimeout(place, ms); });
          });
          document.addEventListener('focusout', function(){
            setTimeout(function(){ if (!isField(document.activeElement)) { active = null; reset(); } }, 250);
          });
          document.addEventListener('input', function(e){ if (e.target === active) sched(); }, true);
          if (vv) { vv.addEventListener('resize', sched); vv.addEventListener('scroll', sched); }
          if (vk) { try { vk.addEventListener('geometrychange', sched); } catch (e) {} }
        })();

        // ---- Nav profile icon + unread badge counts ----
        // Photos are preloaded + decoded first, so users never see one painting in half-way;
        // until then the plain silhouette stays put and swaps once the real photo is ready
        const __photoReady = new Set(), __photoPending = new Set(), __photoFailed = new Set();
        function photoIsReady(url){
          if (!url) return false;
          if (__photoReady.has(url)) return true;
          if (__photoFailed.has(url) || __photoPending.has(url)) return false;
          __photoPending.add(url);
          const finish = ok => {
            __photoPending.delete(url);
            if (!ok) { __photoFailed.add(url); return; }
            __photoReady.add(url);
            try { updateNavProfileIcon(); } catch (e) {}
            try {
              const el = document.getElementById('profile-photo-el');
              if (el && typeof profilePhotoButtonHTML === 'function') el.outerHTML = profilePhotoButtonHTML();
            } catch (e) {}
          };
          const im = new Image();
          im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => finish(true)); };
          im.onerror = () => finish(false);
          im.src = url;
          return false;
        }
        function navProfileIconHTML(cls, outline){
          cls = cls || 'w-6 h-6';
          const rawPhoto = (typeof profileData !== 'undefined' && profileData) ? profileData.photo : null;
          const photo = photoIsReady(rawPhoto) ? rawPhoto : null;
          // Same broken-image fallback as profilePhotoButtonHTML in profile.js: if the photo fails
          // to load, drop back to the plain silhouette instead of a broken-image icon
          return photo
            ? `<span class="${cls} rounded-full overflow-hidden items-center justify-center" style="display:inline-flex;flex-shrink:0;">
                <img alt="Profile photo" src="${photo}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <span class="w-full h-full items-center justify-center" style="display:none;">${outline ? navLineIcon('userOutline', cls) : Icon('user', cls)}</span>
              </span>`
            // Still loading the profile: a plain avatar placeholder. Otherwise one silhouette
            // (NavIcon draws two, and only the nav bars hide the spare one).
            : outline
              // Bottom bar: no photo yet (still loading, or none set) -> a round avatar placeholder in the same 40px circle the photo
              // will fill, so the profile button never shows a bare outline icon that then jumps into a circle
              ? `<span class="${cls} rounded-full overflow-hidden nav-av-ph${(typeof profileIsEmpty === 'function' && profileIsEmpty()) ? ' sk' : ''}" style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;"><svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><circle cx="20" cy="15" r="6.5" fill="currentColor"/><path d="M6.5 40c.8-8.2 6.3-13 13.5-13s12.7 4.8 13.5 13z" fill="currentColor"/></svg></span>`
              : (typeof profileIsEmpty === 'function' && profileIsEmpty())
                ? `<span class="${cls} sk" style="display:inline-block;border-radius:50%;flex-shrink:0;"></span>`
                : Icon('user', cls);
        }

        // Mobile top-bar profile icon: the person's photo, or a filled grey avatar (head + shoulders in a circle)
        // when there is no photo yet, instead of the thin outline silhouette. Same look as the Glimpse placeholder.
        function topbarProfileIconHTML(){
          const rawPhoto = (typeof profileData !== 'undefined' && profileData) ? profileData.photo : null;
          if (photoIsReady(rawPhoto)) return navProfileIconHTML('w-7 h-7', true);
          if (typeof profileIsEmpty === 'function' && profileIsEmpty()) return navProfileIconHTML('w-7 h-7', true);
          return '<span class="w-7 h-7 tb-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" width="100%" height="100%"><circle cx="16" cy="16" r="16" class="tb-av-bg"/><circle cx="16" cy="12.5" r="5" class="tb-av-fg"/><path class="tb-av-fg" d="M6.5 26.2c.9-4.6 4.7-7.2 9.5-7.2s8.6 2.6 9.5 7.2A15.9 15.9 0 0 1 16 32c-3.6 0-7-1.2-9.5-5.8z"/></svg></span>';
        }

        function dnavDisplayName(){
          const p = (typeof profileData !== 'undefined' && profileData) ? profileData : {};
          return (p.name || '').trim() || (p.username ? '@' + String(p.username).replace(/^@/, '') : 'Your profile');
        }
        function dnavInitials(){
          const nm = dnavDisplayName().replace(/^@/, '').trim();
          const parts = nm.split(/\s+/).filter(Boolean);
          let ini = '';
          if (parts.length >= 2) ini = parts[0].charAt(0) + parts[parts.length - 1].charAt(0);
          else if (parts.length === 1) ini = parts[0].slice(0, 2);
          return (ini || 'S').toUpperCase();
        }
        function dnavAvatarHTML(){
          const p = (typeof profileData !== 'undefined' && profileData) ? profileData : {};
          const photo = photoIsReady(p.photo) ? p.photo : null;
          const ini = dnavInitials();
          return `<span class="dnav-av">${photo ? `<img src="${photo}" alt="" onerror="this.remove()">` : ''}<span class="dnav-av-ini">${escapeHtml(ini)}</span></span>`;
        }
        // Top-strip search: opens the Discover panel and filters it as you type
        function dtopSearchFocus(){
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode !== 'discover' && typeof openRightPanel === 'function') openRightPanel('discover', false);
        }
        // Press / anywhere (outside a text field) to jump to the Discover panel search
        document.addEventListener('keydown', function(e){
          if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
          const t = e.target, tag = t && t.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
          if (!(window.innerWidth >= 1100)) return;
          e.preventDefault();
          const focusIt = function(){ const i = document.getElementById('discover-search-input'); if (i && i.offsetParent) i.focus(); };
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode !== 'discover' && typeof openRightPanel === 'function') { openRightPanel('discover', false); setTimeout(focusIt, 120); }
          else focusIt();
        });
        function dtopSearchInput(v){
          if (typeof rightPanelMode === 'undefined' || rightPanelMode !== 'discover') dtopSearchFocus();
          if (typeof onDiscoverSearchInput === 'function') onDiscoverSearchInput(v);
          const side = document.getElementById('discover-search-input');
          if (side && side.value !== v) side.value = v;
        }
        function dtopGreeting(){
          const h = new Date().getHours();
          return h < 12 ? 'Good morning' : (h < 16 ? 'Good afternoon' : 'Good evening');
        }
        function updateNavProfileIcon(){
          const topProf = document.getElementById('topbar-profile-icon');
          if (topProf) topProf.innerHTML = topbarProfileIconHTML();
          const navBtn = document.getElementById('nav-4-icon');
          if (navBtn) navBtn.innerHTML = navProfileIconHTML(undefined, true);
          const dNavBtn = document.getElementById('dnav-4-icon');
          if (dNavBtn) dNavBtn.innerHTML = dnavAvatarHTML();
          const dNavName = document.getElementById('dnav-pname');
          if (dNavName) dNavName.textContent = dnavDisplayName();
          const dTopAv = document.getElementById('dtop-av');
          if (dTopAv) dTopAv.innerHTML = dnavAvatarHTML();
          const dTopName = document.getElementById('dtop-name');
          if (dTopName) dTopName.textContent = dnavDisplayName();
          const dTopGreet = document.getElementById('dtop-greet');
          if (dTopGreet) dTopGreet.textContent = dtopGreeting();
          const dcNavBtn = document.getElementById('dcnav-profile-icon');
          if (dcNavBtn) dcNavBtn.innerHTML = navProfileIconHTML('w-5 h-5 dnav-icon dnav-avatar', false);
        }

        function unreadNotifCount(){ return (typeof notifData !== 'undefined' ? notifData : []).filter(n => !n.read).length; }
        function unreadClassroomNotifCount(){ return (typeof notifData !== 'undefined' ? notifData : []).filter(n => !n.read && n.source === 'classroom').length; }
        function unreadMessageCount(){
          // Total individual unread messages (not just the number of conversations with any).
          const sumUnread = arr => arr.filter(c => c.unread && !c.read).reduce((n, c) => n + (c.unreadCount || 1), 0);
          return sumUnread(primaryConvos) + (typeof collabConvos !== 'undefined' ? sumUnread(collabConvos) : 0);
        }

        // Phone-tray clean-up: message / group-event push notifications for chats that are no longer unread
        let _seenNotifTimer = null;
        function clearSeenMessageNotifications(){
          clearTimeout(_seenNotifTimer);
          _seenNotifTimer = setTimeout(function(){
            try {
              if (!window.__msgBadgeSynced || !navigator.serviceWorker || typeof convoArrays !== 'function') return;
              const unreadIds = new Set();
              convoArrays().flat().forEach(c => { if (c.unread && !c.read) unreadIds.add(String(c.id)); });
              navigator.serviceWorker.getRegistration().then(reg => {
                if (!reg || !reg.getNotifications) return;
                return reg.getNotifications().then(list => list.forEach(n => {
                  const d = n.data || {}, tag = n.tag || '';
                  const isMsg = d.kind === 'message' || d.kind === 'group_event' || /^(msg-|group-event-)/.test(tag);
                  if (!isMsg) return;
                  const id = String(d.convoId || tag.replace(/^(msg-|group-event-)/, ''));
                  if (!unreadIds.has(id)) n.close();
                }));
              }).catch(function(){});
              if (navigator.clearAppBadge && !unreadIds.size) navigator.clearAppBadge().catch(function(){});
            } catch (e) {}
          }, 400);
        }

        function refreshMessagingBadges(){
          if (typeof unreadMessageCount !== 'function') return;
          // Until the first server sync finishes the cached unread numbers can be stale, so show nothing
          // Hidden only until the first sync finishes, and never for more than a few seconds after opening
          const _synced = window.__msgBadgeSynced || (Date.now() - (window.__stitchBootAt || 0)) > 6000;
          const count = _synced ? unreadMessageCount() : 0;
          clearSeenMessageNotifications();
          const navBtn = document.getElementById('nav-3');
          if (navBtn) {
            const iconWrap = navBtn.querySelector('span.relative');
            const existing = document.getElementById('nav3-msg-badge');
            if (count) {
              if (existing) existing.textContent = count;
              else if (iconWrap) iconWrap.insertAdjacentHTML('beforeend', `<span id="nav3-msg-badge" class="absolute -top-1 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">${count}</span>`);
            } else if (existing) {
              existing.remove();
            }
          }
          const dnavBtn = document.getElementById('dnav-3');
          if (dnavBtn) {
            const existing = document.getElementById('dnav-msg-badge');
            if (count) {
              if (existing) existing.textContent = count;
              else dnavBtn.insertAdjacentHTML('beforeend', `<span id="dnav-msg-badge">${count}</span>`);
            } else if (existing) {
              existing.remove();
            }
          }
        }

        // ---- Loading skeletons shown before the app boots ----
        // The Home feed placeholders (stories, posts) are built once in index.html (window.stitchSkel) so the
        // first-paint skeleton and the one shown while the feed loads are the same screen as the real feed.
        function skeletonStoryRowHTML(count){ return window.stitchSkel.story(count); }

        // Real feed data isn't ready yet when these first paint (see renderFeed() in feed.js), so
        // this is what shows in #screen until it is
        let appShellMounted = false;

        // Desktop side nav: outline icons that match the rest of the rail
        const DNAV_SVG = (inner) => `<svg class="w-5 h-5 dnav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
        const DNAV_WORK_ICON = DNAV_SVG('<rect x="4" y="4" width="4" height="16" rx="1.2"/><rect x="10" y="4" width="4" height="12" rx="1.2"/><rect x="16" y="7" width="4" height="13" rx="1.2"/>');
        const DNAV_GEAR_ICON = DNAV_SVG('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6"/>');
        // Collapse the side nav to icons only; the choice is remembered
        function applyDesktopNavState(collapsed){
          document.documentElement.classList.toggle('dnav-collapsed', !!collapsed);
          const t = document.getElementById('dnav-toggle');
          if (t) { t.title = collapsed ? 'Expand menu' : 'Collapse menu'; t.setAttribute('aria-label', t.title); }
        }
        function toggleDesktopNav(){
          const next = !document.documentElement.classList.contains('dnav-collapsed');
          applyDesktopNavState(next);
          try { localStorage.setItem('stitchDnavCollapsed', next ? '1' : '0'); } catch (e) {}
        }
        try { applyDesktopNavState(false); } catch (e) {}

        // ---- Main app shell render (nav bars, floating pill, layout) ----
        function renderApp() {
            if (appShellMounted) return;
            appShellMounted = true;
            const appHTML = `
<div id="app-shell" class="flex flex-col w-full bg-white font-sans relative home-active" style="height:100%;overflow:hidden;padding-top:var(--top-safe-pad);">
  <!-- Desktop-only side nav: hidden on phone widths. A slim icon rail that
       pulls out to show labels on hover, Instagram-sidebar style, pinned to
       the left edge instead of living in the top bar or bottom tab bar. -->
  <div id="desktop-nav">
    <button type="button" id="dnav-back" class="dnav-back" onclick="dnavBack()" aria-label="Back"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Back</button>
    <div id="dnav-main-list" class="dn-grp">
    <button onclick="homeTabTap()" class="dnav-item" id="dnav-0" title="Feed"><svg viewBox="0 0 24 24" class="w-5 h-5 dnav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.5 4H16v14.5a1.5 1.5 0 001.5 1.5h-12A1.5 1.5 0 014 18.5v-13A1.5 1.5 0 015.5 4z"/><path d="M16 9h2.5A1.5 1.5 0 0120 10.5v8a1.5 1.5 0 01-1.5 1.5M7.5 8h5M7.5 11.5h5M7.5 15h3"/></svg><span class="dside-label">Feed</span></button>
    <button onclick="tabTap(1)" class="dnav-item" id="dnav-1" title="Opportunities"><svg viewBox="0 0 24 24" class="w-5 h-5 dnav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/></svg><span class="dside-label">Opportunities</span></button>
    <button onclick="tabTap(3)" class="dnav-item" id="dnav-3" title="Messages">${navLineIcon('messages','w-5 h-5 dnav-icon')}<span class="dside-label">Messaging</span>${unreadMessageCount() ? `<span id="dnav-msg-badge">${unreadMessageCount()}</span>` : ''}</button>
    <button onclick="switchTab(2)" class="dnav-item" id="dnav-2" title="Workspace"><svg viewBox="0 0 24 24" class="w-5 h-5 dnav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 5.6A2 2 0 015 3.6h14a2 2 0 012 2V15a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 14h12.2V3.6M6.2 7.4h5.6M6.2 10.4h3.2M18.2 7v4.6M8.5 20.5h7"/></svg><span class="dside-label">Workspace</span></button>
    <button onclick="dtopOpenFromHere('notifications', function(){ openRightPanel('profile');openOverlay('notifications'); })" class="dnav-item relative" id="dnav-notif" title="Notifications" aria-label="Notifications">${Icon('bellOutline','w-5 h-5 dnav-icon')}<span class="dside-label">Notifications</span>${unreadNotifCount() ? `<span id="dnav-notif-badge">${unreadNotifCount()}</span>` : ''}</button>
    </div>
    <!-- Space tools: shown in place of the main group while a Space is open.
         Workspace sits on top and takes you back out to the Spaces list. -->
    <div id="dnav-classroom-list" class="dn-grp">
    <button onclick="wsRailGo('home')" class="dnav-item" id="dcnav-home" title="Home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 dnav-icon"><path d="M4 11l8-7 8 7v8a2 2 0 01-2 2H6a2 2 0 01-2-2zM10 21v-6h4v6"/></svg><span class="dside-label">Home</span></button>
    <button onclick="wsRailGo('tutor')" class="dnav-item" id="dcnav-tutor" title="My Stittch Tutor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 dnav-icon"><rect x="3" y="5" width="18" height="11" rx="3"/><rect x="9.5" y="2.5" width="5" height="2.5" rx="1"/><path d="M9 16l-2 5M15 16l2 5M8.6 19h6.8"/></svg><span class="dside-label">My Stittch Tutor</span></button>
    <button onclick="wsRailGo('courses')" class="dnav-item" id="dcnav-courses" title="Courses"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 dnav-icon"><path d="M12 6.5C10.3 5.2 8 4.7 4.5 5v12.5c3.5-.3 5.8.2 7.5 1.5 1.7-1.3 4-1.8 7.5-1.5V5c-3.5-.3-5.8.2-7.5 1.5zM12 6.5V19"/></svg><span class="dside-label">Courses</span></button>
    <button onclick="openClassroomNavOverlay('classAnnouncements')" class="dnav-item relative" id="dcnav-notif" title="Notice Board">${Icon('bellOutline','w-5 h-5 dnav-icon')}<span class="dside-label">Notice Board</span>${unreadClassroomNotifCount() ? `<span id="dcnav-notif-badge">${unreadClassroomNotifCount()}</span>` : ''}</button>
    </div>
    <div id="dnav-sub" class="dn-grp" aria-label="Learning tools">
      <div id="dnav-sub-list" class="dsn-list">
      <button type="button" class="dsn" data-g="home" data-k="workspace" onclick="wsSubGo('workspace')">Workspace</button>
      <button type="button" class="dsn" data-g="home" data-k="spaces" onclick="wsSubGo('spaces')">Spaces</button>
      <button type="button" class="dsn" data-g="home" data-k="notice" onclick="wsSubGo('notice')">Notice Board</button>
      <button type="button" class="dsn" data-g="courses" data-k="courses" onclick="wsSubGo('courses')">All courses</button>
      <button type="button" class="dsn" data-g="courses" data-k="courses-enrolled" onclick="wsSubGo('courses-enrolled')">Enrolled</button>
      <button type="button" class="dsn" data-g="courses" data-k="courses-teaching" onclick="wsSubGo('courses-teaching')">Teaching</button>
      <button type="button" class="dsn" data-g="courses" data-k="courses-archived" onclick="wsSubGo('courses-archived')">Archived</button>
      <button type="button" class="dsn" data-g="tutor" data-k="talk" onclick="wsSubGo('talk')">Talk to Stittch Tutor</button>
      <button type="button" class="dsn" data-g="tutor" data-k="library" onclick="wsSubGo('library')">Library</button>
      <button type="button" class="dsn" data-g="tutor" data-k="summary" onclick="wsSubGo('summary')">Summaries</button>
      <button type="button" class="dsn" data-g="tutor" data-k="diagrams" onclick="wsSubGo('diagrams')">Diagrams</button>
      <button type="button" class="dsn" data-g="tutor" data-k="flashcards" onclick="wsSubGo('flashcards')">Flashcards</button>
      <button type="button" class="dsn" data-g="tutor" data-k="quiz" onclick="wsSubGo('quiz')">Quizzes</button>
      <button type="button" class="dsn" data-g="tutor" data-k="saved" onclick="wsSubGo('saved')">Saved</button>
      <button type="button" class="dsn" data-g="tutor" data-k="cheat" onclick="wsSubGo('cheat')">Cheat sheet</button>
      <button type="button" class="dsn" data-g="tutor" data-k="audio" onclick="wsSubGo('audio')">Audio overview</button>
      <button type="button" class="dsn" data-g="tutor" data-k="video" onclick="wsSubGo('video')">Video overview</button>
      <button type="button" class="dsn" data-g="course" data-k="lectures" onclick="wsSubGo('lectures')">Lectures</button>
      <button type="button" class="dsn" data-g="course" data-k="recordings" onclick="wsSubGo('recordings')">Recordings</button>
      <button type="button" class="dsn" data-g="course" data-k="tasks" onclick="wsSubGo('tasks')">Tasks</button>
      <button type="button" class="dsn" data-g="course" data-k="resources" onclick="wsSubGo('resources')">Resources</button>
      <button type="button" class="dsn" data-g="course" data-k="people" onclick="wsSubGo('people')">People</button>
      <button type="button" class="dsn" data-g="course" data-k="report" onclick="wsSubGo('report')">My report</button>
      </div>
    </div>
    <div id="dnav-bottom" class="dn-grp">
    <div id="dnav-credits" class="dnav-credits" aria-live="polite" role="button" tabindex="0" onclick="openPayments('buy')" style="cursor:pointer;"><div class="dc-l">Stittch tokens left</div><div class="dc-n" id="dnav-credits-n">0</div><div class="dc-bar"><u id="dnav-credits-bar"></u></div><div class="dc-s" id="dnav-credits-s">Refills every day</div></div>
    <div id="dnav-themepair" role="group" aria-label="Theme">
      <button type="button" id="dnav-theme-light" class="dnav-item dn-th" onclick="setThemeQuick('light')" title="Light mode" aria-label="Light mode"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="dnav-icon"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg></button>
      <button type="button" id="dnav-theme-dark" class="dnav-item dn-th" onclick="setThemeQuick('dark')" title="Dark mode" aria-label="Dark mode"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="dnav-icon"><path d="M20.5 14.2A8.5 8.5 0 019.8 3.5a8.5 8.5 0 1010.7 10.7z"/></svg></button>
    </div>
    <button onclick="openRightPanel('profile', false);openOverlay('profileMenu')" class="dnav-item" id="dnav-settings" title="Settings">${Icon('settingsOutline','w-5 h-5 dnav-icon')}<span class="dside-label">Settings</span></button>
    <div id="dnav-4" class="dnav-item dnav-profile" role="button" tabindex="0" onclick="tabTap(4)" title="View profile">
      <span id="dnav-4-icon" class="dnav-pav">${dnavAvatarHTML()}</span><span class="dside-label">Your profile</span>
    </div>
    </div>
  </div>
  <!-- Desktop top strip: logo, search, bell, New and the person's name sit straight on the page
       background (no bar). Hidden on phones, which keep #top-bar. -->
  <div id="dtop">
    <img id="dtop-logo" class="dtop-logo" src="${STITCH_WORDMARK_GRADIENT}" data-logo-light="${STITCH_WORDMARK_GRADIENT}" alt="Stittch" onclick="homeTabTap()">
    <div class="dtop-spacer"></div>
    <button type="button" id="dtop-bell" class="dtop-bell" onclick="dtopOpenFromHere('notifications', function(){ openRightPanel('profile');openOverlay('notifications'); })" title="Notifications" aria-label="Notifications">${Icon('bellOutline','w-5 h-5')}${unreadNotifCount() ? `<span id="dtop-bell-badge">${unreadNotifCount()}</span>` : ''}</button>
    <button type="button" id="dtop-new" class="dtop-new" onclick="dtopOpenFromHere('create', function(){ spinDeskPlus();openOverlay('create'); })"><span id="dtop-new-icon" class="plus-morph-icon is-plus" style="display:inline-flex;">${IconBold('plus','w-4 h-4')}</span><span>New</span></button>
    <div id="dtop-me" class="dtop-me" role="button" tabindex="0" onclick="dtopProfileClick()" title="View profile">
      <span id="dtop-av" class="dtop-av">${dnavAvatarHTML()}</span>
      <span class="dtop-who"><small id="dtop-greet">${dtopGreeting()}</small><b id="dtop-name">${escapeHtml(dnavDisplayName())}</b></span>
    </div>
  </div>
  <!-- Desktop-only right panel: Telegram-style info column pinned to the
       right edge. Its content swaps between Profile, Discover, the
       Workspace notebook, and an opened file depending on what triggered
       it (see openRightPanel below), instead of each of those taking
       over the whole content column the way they do on phone. -->
  <div id="desktop-right-panel">
    <div id="desktop-right-panel-header" class="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
      <span id="desktop-right-panel-title" class="font-bold text-base font-display text-gray-900">Profile</span>
      <div class="flex items-center gap-1">
        <div id="desktop-right-panel-actions"></div>
        <button onclick="collapseRightPanel()" title="Hide panel" class="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100">${Icon('arrowRight','w-4 h-4')}</button>
      </div>
    </div>
    <div id="desktop-right-panel-body" class="flex-1 overflow-y-auto flex flex-col"></div>
  </div>
  <!-- Floating tab shown only while the right panel is collapsed --
       clicking it restores the panel to its last width/content. -->
  <button id="nav-reopen-tab" onclick="examFocusShowNav()" title="Show menu">${Icon('arrowLeft','w-4 h-4')}</button>
  <button id="rp-reopen-tab" onclick="expandRightPanel()" title="Show panel">${Icon('arrowLeft','w-4 h-4')}</button>
  <!-- Top Bar -->
  <div id="top-bar" class="flex-shrink-0 sticky top-0 z-10" style="margin-bottom:10px;">
    <div class="max-w-2xl mx-auto px-5 flex items-center justify-between" style="padding-bottom:0.75rem;">
      <div class="flex items-center cursor-pointer" id="topbar-brand" onclick="homeTabTap()">
        <img src="${STITCH_WORDMARK_GRADIENT}" alt="Stittch" style="height:28px;width:auto;object-fit:contain;">
      </div>
      <div class="flex items-center gap-4" id="topbar-icons">
        <button onclick="morphPlusIcon('topbar-create-icon');openOverlay('create')" class="hover:text-blue-300"><span id="topbar-create-icon" class="plus-morph-icon">${gradIcon('<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none"><line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>')}</span></button>
        <button id="notif-bell-btn" onclick="openOverlay('notifications')" aria-label="Notifications" class="relative flex items-center justify-center"><span class="notif-bell-icon" style="display:inline-flex;transform-origin:50% 10%;">${gradIcon(navLineIcon('bellOutline','w-6 h-6'))}</span>${unreadNotifCount() ? `<span id="notif-badge" class="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">${unreadNotifCount()}</span>` : ''}</button>
      </div>
    </div>
    <div class="max-w-2xl mx-auto px-5 pb-3" id="topbar-search-row">
      <button id="topbar-search-box" type="button" onclick="openOverlay('discover')" class="w-full flex items-center gap-2.5 bg-gray-100 text-gray-500 rounded-full px-4 py-2.5 text-sm text-left">
        ${Icon('search','w-4 h-4')}<span>Search people, posts, school, field...</span>
      </button>
    </div>
  </div>

  <!-- Content -->
  <div id="screen" class="flex-1 w-full max-w-2xl mx-auto overflow-y-auto" style="min-height:0;"></div>

  <!-- Overlay (Discover / Inbox / Notifications / Comments / Share / Stories / AI Space) -->
  <div id="overlay" class="hidden absolute left-1/2 -translate-x-1/2 w-full max-w-2xl bg-gray-50 flex flex-col z-20" style="top:0; bottom:0;"></div>

  <!-- Minimized call banner: shown when a call is live but the person
       tapped back to browse the rest of the app instead of ending it
       (see minimizeCall/resumeCall in chat.js) -- the call itself (its
       WebRTC connections and local mic/camera stream) keeps running the
       whole time this is up; tapping the name/timer row re-opens the call
       screen, the red button ends the call outright, and the row of three
       icons below (message / notes / add-to-call) work without re-opening
       the call -- see callBannerMessage/openCallNotes/callBannerAddToCall
       in chat.js.
       Lives outside #overlay (which minimizeCall clears) so it survives
       being minimized and stays reachable from every tab.
       Styled like a native "ongoing call" card: light card + dark mute
       button in light mode, dark card + light mute button in dark mode
       (see .call-min-mute-btn in styles.css), so it always reads clearly
       against either theme rather than only looking right in one.
       Draggable: starts as a top bar, but the person can press and drag it
       (anywhere except the three buttons) to pull it out of the way of
       whatever it's covering -- it then shrinks into a small movable card
       that stays wherever it's dropped, clamped to the screen, so the rest
       of the app underneath stays reachable while the call keeps running.
       See callBannerDragStart/callBannerRowClick in chat.js. -->
  <div id="call-minimized-banner" class="hidden" onpointerdown="callBannerDragStart(event)" style="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top, 0px) + 10px);z-index:25;max-width:calc(42rem - 24px);margin:0 auto;touch-action:none;">
    <div class="call-min-card rounded-2xl overflow-hidden bg-white">
      <div onclick="callBannerRowClick(event)" class="flex items-center gap-3 px-4 py-3 select-none cursor-grab">
        <div class="flex-1 min-w-0">
          <div id="call-minimized-name" class="text-sm font-semibold text-gray-900 truncate font-display">Call</div>
          <div class="text-xs text-gray-500 truncate"><span id="call-minimized-label">Call in progress</span> · <span id="call-minimized-timer">00:00</span></div>
        </div>
        <button onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();callBannerToggleMute()" id="call-minimized-mute-btn" title="Mute" class="call-min-mute-btn w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0">
          ${Icon('mic','w-4 h-4')}
        </button>
        <button onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();callBannerEnd()" title="End call" class="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center flex-shrink-0">
          ${Icon('phoneHangup','w-4 h-4')}
        </button>
      </div>
      <div class="call-min-actions flex items-center border-t border-gray-100">
        <button onpointerdown="event.stopPropagation()" id="call-minimized-msg-btn" onclick="event.stopPropagation();callBannerMessage()" title="Message" class="flex-1 py-2.5 flex items-center justify-center text-gray-600">${Icon('comment','w-4 h-4')}</button>
        <button onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();openCallNotes()" title="Notes" class="flex-1 py-2.5 flex items-center justify-center text-gray-600" style="border-left:1px solid rgba(0,0,0,0.06);border-right:1px solid rgba(0,0,0,0.06);">${Icon('edit','w-4 h-4')}</button>
        <button onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();callBannerAddToCall()" title="Add to call" class="flex-1 py-2.5 flex items-center justify-center text-gray-600">${Icon('plus','w-4 h-4')}</button>
      </div>
    </div>
  </div>

  <!-- Call notes: jot down notes while a call is in progress (opened via the
       pencil icon on the minimized call banner above). Kept as its own
       small modal, separate from the call screen and the minimized banner,
       so it keeps working while the call is minimized -- and the note text
       (callNotes in chat.js, keyed by conversation) is saved through the
       same queueSaveUserState mechanism as everything else, so it's still
       there after the call ends. -->
  <div id="callNotesModal" class="hidden absolute inset-0 z-50 flex items-end justify-center" style="background:rgba(0,0,0,0.5);box-sizing:border-box;">
    <div id="callNotesPanel" class="bg-white rounded-t-3xl w-full p-5" style="max-width:42rem;box-shadow:0 -10px 40px rgba(0,0,0,0.25);padding-bottom:calc(env(safe-area-inset-bottom, 16px) + 16px);height:78vh;max-height:calc(100% - 16px);display:flex;flex-direction:column;box-sizing:border-box;">
      <div class="flex items-center justify-between mb-3">
        <div class="text-lg font-bold text-[${NAVY}] font-display truncate" id="callNotesModalTitle">Call notes</div>
        <button onclick="closeCallNotesModal()" class="text-gray-400 flex-shrink-0" aria-label="Close">${IconBold('close','w-5 h-5')}</button>
      </div>
      <textarea id="callNotesTextarea" rows="6" placeholder="Type notes while the call is in progress -- they'll still be here after it ends." oninput="handleCallNotesInput()" class="w-full text-sm text-gray-800 rounded-2xl p-3" style="flex:1;min-height:0;background:#f3f4f6;outline:none;resize:none;"></textarea>
      <div class="text-[11px] text-gray-400 mt-2" id="callNotesSavedHint">Saved automatically</div>
    </div>
  </div>
  <!-- Add someone to a running space call (see openLectureAddPeople in courses.js): lists only
       people who have already joined the space. -->
  <div id="lectureAddModal" class="hidden absolute inset-0 z-50 flex items-end justify-center" style="background:rgba(0,0,0,0.5);">
    <div class="bg-white rounded-t-3xl w-full p-5" style="max-width:42rem;box-shadow:0 -10px 40px rgba(0,0,0,0.25);padding-bottom:calc(env(safe-area-inset-bottom, 16px) + 16px);max-height:70vh;display:flex;flex-direction:column;">
      <div class="flex items-center justify-between mb-2">
        <div class="text-lg font-bold text-[${NAVY}] font-display">Add to call</div>
        <button onclick="closeLectureAddPeople()" class="text-gray-400 flex-shrink-0" aria-label="Close">${IconBold('close','w-5 h-5')}</button>
      </div>
      <div class="text-xs text-gray-400 mb-2">Only people who have joined this space can be added.</div>
      <div id="lectureAddList" class="overflow-y-auto" style="min-height:0;"></div>
    </div>
  </div>
  <!-- Note: a minimized live lecture is NOT shown as a global floating
       banner like the 1:1/group call above. Instead it's rendered inline
       inside classDetailHTML(), pinned just below the Stream/Classwork/
       People tab row, for as long as the person is looking at that
       space's detail screen (see lectureMinimizedBannerHTML in
       courses.js) -- minimizing a lecture always returns to that screen. -->
  <!-- Plays a minimized call's remote audio so it's still audible while
       browsing elsewhere -- the call screen's own <video>/<audio>
       elements are destroyed the moment #overlay is cleared, so without
       this, minimizing would go silent even though the call is still
       actually connected (see minimizeCall/attachCallRemoteVideo). -->
  <audio id="call-bg-audio" autoplay playsinline class="hidden"></audio>

  <!-- Flashcard study modal -->
  <div id="flashModal" class="hidden absolute inset-0 z-30 flex flex-col fc-root" style="z-index:30;">
    <div id="flashModalContent" class="flex-1 flex flex-col min-h-0"></div>
  </div>

  <!-- Challenge Arena modal: Set Up a Challenge / Challenge created / Invite a Friend -->
  <div id="challengeModal" class="hidden absolute inset-0 z-40 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.55);" onclick="if(event.target===this) closeChallengeModal()">
    <div class="bg-white w-full p-6 confirm-sheet" style="max-width:640px;max-height:90vh;max-height:90dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div id="challengeModalContent"></div>
    </div>
  </div>

  <!-- Leave Workspace confirmation modal -->
  <div id="leaveClassModal" class="hidden absolute inset-0 z-40 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.5);" onclick="if(event.target===this) closeLeaveClassModal()">
    <div class="bg-white w-full p-6 text-center confirm-sheet" style="max-width:640px;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div class="sheet-top-icon w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" id="leaveClassModalIcon" style="background:rgba(107,114,128,0.16);color:#6b7280;">${IconBold('back','w-5 h-5')}</div>
      <div class="text-lg font-bold text-[${NAVY}] font-display mb-2" id="leaveClassModalTitle">Leave this space?</div>
      <div class="text-sm text-gray-500 mb-6" id="leaveClassModalMessage">You'll be removed from this space and its materials until you rejoin.</div>
      <div class="flex gap-3">
        <button onclick="closeLeaveClassModal()" id="leaveClassModalCancelBtn" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Cancel</button>
        <button onclick="confirmLeaveClassroomYes()" id="leaveClassModalConfirmBtn" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm">Leave</button>
      </div>
    </div>
  </div>

  <!-- Exam Exit confirmation modal (native confirm() is blocked inside the
       Apps Script sandboxed iframe, so this in-app modal replaces it) -->
  <div id="examExitModal" class="hidden absolute inset-0 z-50 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.5);" onclick="if(event.target===this) closeExamExitModal()">
    <div class="bg-white w-full p-6 text-center confirm-sheet" style="max-width:640px;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div class="sheet-top-icon w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:rgba(107,114,128,0.16);color:#6b7280;">${IconBold('back','w-5 h-5')}</div>
      <div class="text-lg font-bold text-[${NAVY}] font-display mb-2">Exit this test?</div>
      <div class="text-sm text-gray-500 mb-6" id="examExitMessage">Leaving now ends the test and locks in your current progress. Your score won't be shown until the test is complete.</div>
      <div class="flex gap-3">
        <button onclick="closeExamExitModal()" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Cancel</button>
        <button onclick="confirmExamExitYes()" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm">Exit</button>
      </div>
    </div>
  </div>

  <!-- Generic app-styled confirm (replaces window.confirm, which shows
       "mystitch.vercel.app says" chrome from the hosting platform instead
       of looking like part of the app). See openAppConfirmModal below. -->
  <div id="appConfirmModal" role="dialog" aria-modal="true" aria-labelledby="appConfirmModalTitle" class="hidden absolute inset-0 z-50 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.5);" onclick="if(event.target===this) closeAppConfirmModal()">
    <div class="bg-white w-full p-6 text-center confirm-sheet" style="max-width:640px;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div id="appConfirmModalIcon" class="sheet-top-icon w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:rgba(107,114,128,0.16);color:#6b7280;">${Icon('trash','w-6 h-6')}</div>
      <div class="text-lg font-bold text-[${NAVY}] font-display mb-2" id="appConfirmModalTitle">Are you sure?</div>
      <div class="text-sm text-gray-500 mb-6" id="appConfirmModalMessage"></div>
      <div class="flex gap-3">
        <button onclick="closeAppConfirmModal()" id="appConfirmModalCancelBtn" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Cancel</button>
        <button onclick="confirmAppConfirmYes()" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm" id="appConfirmModalConfirmBtn">Confirm</button>
      </div>
    </div>
  </div>


  <!-- In-app text prompt (replaces the browser's prompt(), which installed iOS web apps block).
       See openAppPromptModal in games.js. -->
  <div id="appPromptModal" role="dialog" aria-modal="true" aria-labelledby="appPromptModalTitle" class="hidden absolute inset-0 z-50 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.5);" onclick="if(event.target===this) closeAppPromptModal()">
    <div class="bg-white w-full p-6 confirm-sheet" style="max-width:640px;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div class="text-lg font-bold text-[${NAVY}] font-display mb-4 text-center" id="appPromptModalTitle">Edit</div>
      <input id="appPromptModalInput" type="text" autocomplete="off" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-5" style="outline:none;" onkeydown="if(event.key==='Enter'){event.preventDefault();confirmAppPromptSave();}">
      <textarea id="appPromptModalTextarea" rows="4" class="hidden w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm mb-5" style="outline:none;resize:none;"></textarea>
      <div class="flex gap-3">
        <button onclick="closeAppPromptModal()" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Cancel</button>
        <button onclick="confirmAppPromptSave()" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm" id="appPromptModalSaveBtn">Save</button>
      </div>
    </div>
  </div>

  <!-- Stittch Bot subscribe sheet: slides up like the confirm sheet above, but shows what the
       person is subscribing to before they pay. Filled by openCareerSubscribeSheet (jobs.js). -->
  <div id="careerSubscribeModal" class="hidden absolute inset-0 z-50 flex items-end justify-center confirm-sheet-wrap" style="background:rgba(0,0,0,0.5);" onclick="if(event.target===this) closeCareerSubscribeSheet()">
    <div class="bg-white w-full p-6 confirm-sheet" style="max-width:640px;max-height:90vh;max-height:90dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;border-radius:24px 24px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,0.2);"><div style="width:40px;height:4px;border-radius:9999px;background:rgba(10,37,64,0.18);margin:-8px auto 16px;"></div>
      <div id="careerSubscribeModalContent"></div>
    </div>
  </div>

  <!-- Note: the old center-screen "Stittch" alert modal (appAlertModal) has
       been replaced by a dismissible top banner -- see openAppAlertModal
       in games.js, styled like pushInAppNotification's reminder toasts. -->

  <!-- Edit Profile: fields sit flush on the page background, same margin
       as every other full-screen surface in the app -- no separate
       floating/shadowed card on top of it. -->
  <div id="editProfileModal" class="hidden absolute inset-0 z-40" style="background:#ffffff;padding-top:calc(env(safe-area-inset-top, 12px) + 20px);padding-bottom:88px;overflow-y:hidden;">
    <div id="editProfileModalContent" class="max-w-2xl mx-auto px-5 w-full"></div>
  </div>

  <!-- Fullscreen viewer for a profile photo (your own, from Edit Profile,
       or someone else's, from their Profile view). View-only: no upload/
       change controls here. White in light mode, matching every other
       full-screen surface in the app, and follows dark-mode like the rest
       of .bg-white (see styles.css). -->
  <div id="profilePhotoViewerModal" class="hidden fixed inset-0 z-50 bg-white flex flex-col">
    <div class="flex items-center gap-3 flex-shrink-0 px-3" style="padding-top:calc(env(safe-area-inset-top, 12px) + 12px); padding-bottom:12px;">
      <button onclick="closeProfilePhotoViewer()" class="w-11 h-11 flex items-center justify-center flex-shrink-0" style="color:${NAVY}" aria-label="Back">${IconBold('back','w-6 h-6')}</button>
      <div id="profilePhotoViewerName" class="font-bold text-base truncate" style="color:${NAVY}"></div>
    </div>
    <div class="flex-1 flex items-center justify-center overflow-hidden">
      <img alt="Profile photo" id="profilePhotoViewerImg" src="" class="w-full h-auto max-h-full object-contain">
    </div>
  </div>

  <!-- Crop/resize step for a newly-picked profile photo, before it's saved.
       Opens between "choose a file" and "it's now your profile picture" --
       handleProfilePhotoSelected loads the picked file in here instead of
       saving it straight away; confirmPhotoCrop() is what actually commits
       the cropped result to profileData.photo. Square crop box since
       avatars render as circles (via CSS) everywhere else in the app --
       cropping square first, same as most apps, is what makes that circle
       come out looking right instead of stretched. -->
  <div id="photoCropModal" class="hidden fixed inset-0 z-50 flex flex-col" style="background:#000000;">
    <div class="flex items-center justify-between px-4 flex-shrink-0" style="padding-top:calc(env(safe-area-inset-top, 12px) + 12px); padding-bottom:12px;">
      <button onclick="cancelPhotoCrop()" class="text-white text-sm font-semibold px-2 py-1">Cancel</button>
      <div class="text-white text-sm font-semibold">Move and Scale</div>
      <button onclick="confirmPhotoCrop()" class="text-sm font-bold px-2 py-1" style="color:#1e90ff;">Save</button>
    </div>
    <div class="flex-1 min-h-0 flex items-center justify-center overflow-hidden" style="position:relative;">
      <div id="cropperImageWrap" style="max-width:92vw; max-height:100%; width:340px;">
        <img alt="Image" id="cropperImage" src="" style="display:block; max-width:100%;">
      </div>
    </div>
    <div class="flex-shrink-0 px-6 flex items-center gap-3" style="padding-top:18px; padding-bottom:calc(env(safe-area-inset-bottom, 12px) + 24px);">
      <span class="text-white flex-shrink-0" style="opacity:0.6;">${Icon('camera','w-4 h-4')}</span>
      <input id="cropZoomSlider" type="range" min="0" max="100" value="0" oninput="onCropZoomInput(this.value)" class="flex-1" style="accent-color:#1e90ff;">
      <span class="text-white flex-shrink-0">${Icon('camera','w-5 h-5')}</span>
    </div>
  </div>

  <!-- Persistent, always-present profile photo file picker. Kept outside any
       screen/modal so any "change profile picture" control (the Edit Profile
       form, or the + badge on the story bubble) can trigger it, regardless of
       which tab or overlay is currently showing. -->
  <input type="file" id="profile-photo-input" accept="image/*" class="hidden" onchange="handleProfilePhotoSelected(event)">
  <input type="file" id="class-photo-input" accept="image/*" class="hidden" onchange="handleClassPhotoSelected(event)">
  <input type="file" id="course-photo-input" accept="image/*" class="hidden" onchange="handleCoursePhotoSelected(event)">
  <input type="file" id="glimpse-media-input" accept="image/*,video/*" class="hidden" onchange="handleGlimpseMediaSelected(event)">

  <!-- Solid backdrop sitting directly behind the bottom nav bars. Stittch
       Bot (and Notice Board) deliberately leave a
       nav-bar-height gap open under their overlay so the taskbar stays
       visible underneath (see openOverlay's keepsTaskbar block) -- as
       that bar hides/retracts on scroll its own background fades out
       along with it (see applyBottomNavVisual), which used to leave the
       vacated sliver showing whatever's mounted behind it (the Workspace
       screen's own content) instead of a clean, opaque fill. This sits
       just behind the nav bars (below their z-10, above #screen's
       default stacking) so that gap is always solid white/dark instead
       of ever going transparent, no matter how far the bar has slid. -->
  <div id="nav-bottom-backdrop" class="bg-white" style="display:none;position:absolute;left:0;right:0;bottom:0;height:calc(5rem + env(safe-area-inset-bottom, 0px));z-index:5;pointer-events:none;"></div>

  <!-- Bottom Nav -->
  <div id="bottom-nav" class="bg-white flex-shrink-0 sticky bottom-0 z-10 nav-bar-floating nav-bare">
    <div class="max-w-2xl mx-auto nav-float-row">
      <div class="nav-pill">
        <button onclick="homeTabTap()" class="flex flex-col items-center nav-flat-item" id="nav-0" aria-label="Feed">${NavIcon('feed','feed','w-6 h-6')}<span class="nav-pill-label">Feed</span></button>
        <button onclick="tabTap(1)" class="flex flex-col items-center nav-flat-item" id="nav-1" aria-label="Opportunities">${NavIcon('bulb','bulb','w-7 h-7')}<span class="nav-pill-label">Jobs</span></button>
        <button onclick="tabTap(3)" class="flex flex-col items-center relative nav-flat-item" id="nav-3" aria-label="Messaging"><span class="relative">${NavIcon('messages','messages','w-6 h-6')}${unreadMessageCount() ? `<span id="nav3-msg-badge" class="absolute -top-1 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">${unreadMessageCount()}</span>` : ''}</span><span class="nav-pill-label">Chats</span></button>
        <button onclick="tabTap(4)" class="flex flex-col items-center nav-flat-item nav-prof-in" id="nav-4" aria-label="Profile"><span id="nav-4-icon" class="inline-flex">${navProfileIconHTML(undefined, true)}</span></button>
      </div>
      <!-- Workspace sits on its own round pill to the right; Profile is the last tab inside the bar -->
      <button onclick="switchTab(2)" class="nav-flat-item nav-ws-solo" id="nav-2" aria-label="Workspace">${NavIcon('desk','desk','w-6 h-6')}<span class="nav-pill-label">Workspace</span></button>
    </div>
  </div>

  <!-- Workspace Bottom Nav (only visible inside the Workspace tab). Same
       flat, edge-to-edge bar as #bottom-nav (nav-bar-floating + nav-bare),
       rather than a detached floating pill, and stays up (with Stittch Bot
       and Alerts reserving a gap for it) instead of being hidden there. -->
  <div id="classroom-nav" class="bg-white flex-shrink-0 sticky bottom-0 z-10 nav-bar-floating nav-bare" style="display:none;">
    <div class="max-w-2xl mx-auto flex pt-3">
      <button onclick="studySubTab('resources')" class="flex-1 flex flex-col items-center nav-flat-item" id="cnav-resources">${NavIcon('folderOutline','folder','w-5 h-5')}<span class="text-[9px] font-medium leading-none mt-1">Resources</span></button>
      <button onclick="studySubTab('exams')" class="flex-1 flex flex-col items-center nav-flat-item" id="cnav-practice">${NavIcon('editOutline','edit','w-5 h-5')}<span class="text-[9px] font-medium leading-none mt-1">Practice</span></button>
      <button onclick="openAIClass()" class="flex-1 flex flex-col items-center nav-flat-item" id="cnav-ai">${NavIcon('botOutline','bot','w-5 h-5')}<span class="text-[9px] font-medium leading-none mt-1">Stittch Bot</span></button>
      <button onclick="openClassroomNavOverlay('classAnnouncements')" class="flex-1 flex flex-col items-center nav-flat-item" id="cnav-notif"><span class="relative">${NavIcon('bellOutline','bell','w-5 h-5')}${unreadClassroomNotifCount() ? `<span id="cnav-notif-badge" class="absolute -top-1 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">${unreadClassroomNotifCount()}</span>` : ''}</span><span class="text-[9px] font-medium leading-none mt-1">Notice Board</span></button>
    </div>
  </div>

</div>`;
            const appEl = document.getElementById('app');
            appEl.innerHTML = appHTML;
            setupTopBarScroll();
            setupBottomNavScroll();
            switchTab(0);
            requestAnimationFrame(() => applyDefaultRightPanel(currentTab));
            setTimeout(() => applyDefaultRightPanel(currentTab), 150);
            setTimeout(() => applyDefaultRightPanel(currentTab), 500);
        }

        /* Desktop headers never hide on scroll. If a header was tucked away on a narrow width (phone, or browser
           zoom / a resized window) and the page then becomes desktop-wide, put every header back in place. */
        function restoreStaticHeaders(){
          try {
            document.querySelectorAll('[data-hos-hidden="1"], .ws-hdr-s, #top-bar').forEach(function(el){
              if (el.dataset && el.dataset.hosHidden === '1') el.dataset.hosHidden = '0';
              if (el.dataset && el.dataset.hidden === '1') el.dataset.hidden = '0';
              el.__hid = false;
              el.style.transform = ''; el.style.marginTop = ''; el.style.opacity = ''; el.style.pointerEvents = '';
            });
            document.querySelectorAll('#bottom-nav, #classroom-nav').forEach(function(n){ n.style.transform = ''; n.style.marginBottom = ''; n.style.opacity = ''; });
            document.documentElement.style.setProperty('--nav-hide-px', '0px');
            if (typeof bottomNavOffset !== 'undefined') bottomNavOffset = 0;
          } catch (e) {}
        }
        window.restoreStaticHeaders = restoreStaticHeaders;
        window.addEventListener('resize', function(){
          if (window.innerWidth >= 1100) restoreStaticHeaders();
          if (window.innerWidth >= 1100 && typeof rightPanelMode !== 'undefined' && rightPanelMode === null) {
            applyDefaultRightPanel(currentTab);
          }
        });

        const FORMSPREE_FORM_ID = 'xaqrgkkv';
        const SUGGESTIONS_EMAIL = 'support@stittch.com';

        let currentTab = 0;
        let studySub = 'resources';
        const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
        let classSchedule = [];       
        let studyReminders = [];      
        let notifiedKeys = new Set(); 
        let jobsSub = 'all';
        let careerMenuOpen = false;
        let inboxFilter = 'general';

        let topBarOffset = 0;
        let topBarLastScroll = 0;

        // ---- Top/bottom nav bar scroll & show/hide behavior ----
        // Hide-on-scroll headers: scrolling down tucks the header away, scrolling up (even a little) brings
        // it straight back, and at the very top it is always showing.
        // 1) Home feed top bar (logo, +, bell, search row), which sits above #screen.
        function setupTopBarScroll(){
          const screenEl = document.getElementById('screen');
          const bar = document.getElementById('top-bar');
          if (!screenEl || !bar || screenEl._topBarBound) return;
          screenEl._topBarBound = true;
          let last = 0;
          // Hiding/showing the bar resizes #screen, which makes the browser nudge scrollTop (clamping /
          // scroll anchoring). That nudge used to read as "scrolled up" and flip the bar straight back,
          // so it flickered. Turn anchoring off and ignore scroll events while the bar is animating.
          screenEl.style.overflowAnchor = 'none';
          let lockUntil = 0;
          screenEl._topBarLock = () => { lockUntil = performance.now() + 380; };
          screenEl.addEventListener('scroll', () => {
            if (typeof currentTab !== 'undefined' && currentTab !== 0) return;
            if (window.innerWidth >= 1100) return;   // desktop: the top bar stays put
            const y = Math.max(0, screenEl.scrollTop);
            if (performance.now() < lockUntil) { last = y; return; }
            const dy = y - last;
            if (y <= 8) setTopBarHidden(false);
            else if (dy > 6) setTopBarHidden(true);
            else if (dy < -6) setTopBarHidden(false);
            if (Math.abs(dy) > 6 || y <= 8) last = y;
          }, { passive: true });
        }
        function setTopBarHidden(hide){
          const bar = document.getElementById('top-bar');
          if (!bar || (bar.dataset.hidden === '1') === hide) return;
          bar.dataset.hidden = hide ? '1' : '0';
          const scr = document.getElementById('screen');
          if (scr && scr._topBarLock) scr._topBarLock();
          const h = bar.offsetHeight;
          bar.style.transition = 'transform .22s ease-out, margin-top .22s ease-out, opacity .22s ease-out';
          bar.style.transform = hide ? 'translateY(-24px)' : 'translateY(0)';
          bar.style.marginTop = hide ? ('-' + (h + 10) + 'px') : '0px';
          bar.style.opacity = hide ? '0' : '1';
          bar.style.pointerEvents = hide ? 'none' : '';
        }

        function resetTopBar(){
          topBarOffset = 0;
          topBarLastScroll = 0;
          const topBar = document.getElementById('top-bar');
          if (topBar) {
            topBar.dataset.hidden = '0';
            topBar.style.transform = 'translateY(0)'; topBar.style.opacity = '1';
            topBar.style.marginTop = '0px'; topBar.style.pointerEvents = '';
          }
        }

        // 2) Page headers inside #overlay (lists, settings, info pages, long reading pages). Long pages hide the
        // header when the person scrolls down to read and bring it back as soon as they scroll up. Headers that
        // pass hideOnScroll:true always do it; every other overlay header does it too on pages that are long
        // enough, except step-by-step flows (.pa-flow), pages with typing fields, and headers marked
        // hideOnScroll:false (data-hos-off). Chats have their own header and are not touched.
        (function(){
          const lastY = new WeakMap();
          function stickyTarget(head, scroller){
            let el = head;
            while (el && el !== scroller) {
              if (getComputedStyle(el).position === 'sticky') return el;
              el = el.parentElement;
            }
            return null;
          }
          function scrollerOf(el){
            let p = el.parentElement;
            while (p) {
              const oy = getComputedStyle(p).overflowY;
              if (oy === 'auto' || oy === 'scroll') return p;
              p = p.parentElement;
            }
            return null;
          }
          // A header that sits above the scrolling area (not inside it): found by walking up from the scroller
          function outsideHead(sc){
            let el = sc;
            while (el && el.id !== 'overlay') {
              let p = el.previousElementSibling;
              while (p) {
                if (p.classList && p.classList.contains('ov-sticky-head')) return p.hasAttribute('data-hos-off') ? null : p;
                if (p.children && p.children.length === 1 && p.firstElementChild.classList.contains('ov-sticky-head')) return p.firstElementChild.hasAttribute('data-hos-off') ? null : p.firstElementChild;
                // a wrapper holding the header next to its desktop breadcrumb (e.g. Select network)
                if (p.children && p.children.length > 1) { const inner = p.querySelector(':scope > .ov-sticky-head'); if (inner) return inner.hasAttribute('data-hos-off') ? null : inner; }
                p = p.previousElementSibling;
              }
              el = el.parentElement;
            }
            return null;
          }
          function autoOk(sc){
            if (sc.id === 'create-post-scroll' || sc.closest('.pa-flow') || sc.querySelector('.pa-flow')) return false;
            return !sc.querySelector('textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=range])');
          }
          document.addEventListener('scroll', (e) => {
            const sc = e.target;
            if (!sc || sc.nodeType !== 1 || !sc.closest || !sc.closest('#overlay')) return;
            if (window.innerWidth >= 1100) return;                     // desktop: headers stay put, the page scrolls beneath them
            let head = sc.querySelector('[data-hos]'), tgt = null, outside = false;
            // A header that asked to hide on scroll (data-hos) may sit above the scroller (Apply / Enroll)
            if (!head) { const oh = outsideHead(sc); if (oh && oh.hasAttribute('data-hos')) { tgt = oh; outside = true; } }
            // Pages that asked for it hide their header even when they are only a little taller than the screen
            if (sc.scrollHeight < sc.clientHeight * ((head || tgt) ? 1.08 : 1.35)) return;      // short pages: nothing to hide
            if (!head && !tgt) {
              if (!autoOk(sc) || sc.querySelector('.ov-sticky-head[data-hos-off]')) return;
              head = sc.querySelector('.ov-sticky-head:not([data-hos-off])');
              if (!head) { tgt = outsideHead(sc); outside = !!tgt; }
            }
            if (head) {
              if (head.closest('.pa-flow') || scrollerOf(head) !== sc) return;
              tgt = stickyTarget(head, sc);
            }
            if (!tgt) return;
            const y = Math.max(0, sc.scrollTop);
            if (performance.now() < (sc._hosLock || 0)) { lastY.set(sc, y); return; }   // ignore the scroll nudge caused by our own resize
            const prev = lastY.has(sc) ? lastY.get(sc) : 0;
            const dy = y - prev;
            let hide = null;
            if (y <= 8) hide = false; else if (dy > 6) hide = true; else if (dy < -6) hide = false;
            if (hide === null) return;
            lastY.set(sc, y);
            const isHidden = tgt.dataset.hosHidden === '1';
            if (isHidden === hide) return;
            tgt.dataset.hosHidden = hide ? '1' : '0';
            if (outside) {
              // above the scroller: slide up and give the space back to the page
              sc._hosLock = performance.now() + 380; sc.style.overflowAnchor = 'none';
              if (hide) tgt.dataset.hosH = String(tgt.offsetHeight);
              tgt.style.transition = 'margin-top .22s ease-out, transform .22s ease-out, opacity .22s ease-out';
              tgt.style.marginTop = hide ? ('-' + (tgt.dataset.hosH || tgt.offsetHeight) + 'px') : '0px';
              tgt.style.transform = hide ? 'translateY(-30%)' : 'translateY(0)';
              tgt.style.opacity = hide ? '0' : '1';
              tgt.style.pointerEvents = hide ? 'none' : '';
              // a fast flick can reach the top while scroll events are being ignored: show the header again there
              if (hide) setTimeout(() => { if (sc.scrollTop <= 8 && tgt.dataset.hosHidden === '1') { tgt.dataset.hosHidden = '0'; tgt.style.marginTop = '0px'; tgt.style.transform = 'translateY(0)'; tgt.style.opacity = '1'; tgt.style.pointerEvents = ''; } }, 420);
              return;
            }
            tgt.style.transition = 'transform .22s ease-out';
            tgt.style.willChange = 'transform';
            tgt.style.transform = hide ? 'translateY(-110%)' : 'translateY(0)';
          }, true);
        })();

        let bottomNavOffset = 0;
        let bottomNavLastScroll = 0;
        let bottomNavSettleTimer = null;
        let activeNavGapSyncEl = null;

        function syncActiveNavGap(navHeight){
          if (activeNavGapSyncEl) activeNavGapSyncEl.style.bottom = (navHeight - bottomNavOffset) + 'px';
        }

        function activeBottomNavEl(){
          const classroomNav = document.getElementById('classroom-nav');
          if (classroomNav && classroomNav.style.display !== 'none') return classroomNav;
          // The main bottom nav floats in place: it never slides away on scroll or tap (only the Workspace bar does)
          return null;
        }

        function applyBottomNavVisual(nav, ratio){
          const navHeight = nav.offsetHeight || 64;
          // Re-assert the transition on every call rather than relying on it having been set once at
          // boot (setupBottomNavScroll)
          nav.style.transition = 'transform 0.22s ease-out, margin-bottom 0.22s ease-out, background-color 0.22s ease-out';
          nav.style.transform = `translateY(${ratio * navHeight}px)`;
          nav.style.marginBottom = `-${ratio * navHeight}px`;
          // Lets empty-page messages cancel out the screen resizing, so they stay put (see .empty-center)
          document.documentElement.style.setProperty('--nav-hide-px', (ratio * navHeight) + 'px');
          const flatOpacity = Math.max(0, 1 - (ratio / 0.55));
          const bgOpacity = Math.max(0, 1 - ratio);
          const isDark = document.body.classList.contains('dark-mode');
          nav.style.backgroundColor = isDark ? `rgba(22,22,22,${bgOpacity})` : `rgba(255,255,255,${bgOpacity})`;
          nav.style.boxShadow = bgOpacity <= 0 ? 'none' : '';
          nav.querySelectorAll('.nav-flat-item').forEach(item => {
            item.style.transition = 'opacity 0.22s ease-out';
            item.style.opacity = String(flatOpacity);
          });
        }

        function setupBottomNavScroll(){
          const screenEl = document.getElementById('screen');
          if (!screenEl) return;
          [document.getElementById('bottom-nav'), document.getElementById('classroom-nav')].forEach(nav => {
            if (nav) {
              nav.style.willChange = 'transform, margin-bottom, background-color';
              nav.style.transition = 'transform 0.22s ease-out, margin-bottom 0.22s ease-out, background-color 0.22s ease-out';
              nav.querySelectorAll('.nav-flat-item').forEach(item => {
                item.style.transition = 'opacity 0.22s ease-out';
              });
            }
          });
          attachTaskbarScrollHandler(screenEl);
          if (typeof setupPullToRefresh === 'function') setupPullToRefresh(screenEl);
          // Tapping a post's like / comment / repost / save / share button is a reaction, not a
          // "show or hide the menu" tap, so it must leave the nav bar exactly as it is
          // (The button's own handler can swap its icon before this click bubbles up here, which
          // detaches e.target, so look at the path the click took rather than at e.target)
          const REACTION_BTN_RE = /^(like|comment|repost|save|share)-btn-/;
          const isPostReactionTap = (e) => {
            if (!e) return false;
            const path = (typeof e.composedPath === 'function') ? e.composedPath() : [];
            if (path.length) return path.some(el => el && el.id && REACTION_BTN_RE.test(el.id));
            return !!(e.target && e.target.closest && e.target.closest('[id^="like-btn-"], [id^="comment-btn-"], [id^="repost-btn-"], [id^="save-btn-"], [id^="share-btn-"]'));
          };
          screenEl.addEventListener('click', (e) => {
            // Tapping a post caption (to expand / fold it) must never push the taskbar away
            if (e && e.target && e.target.closest && e.target.closest('.post-caption-wrap')) return;
            if (isPostReactionTap(e)) return;
            toggleBottomNav();
          }, { passive: true });
          const overlayEl = document.getElementById('overlay');
          if (overlayEl) overlayEl.addEventListener('click', (e) => { if (isPostReactionTap(e)) return; toggleBottomNav(); }, { passive: true });
          // Notice Board / Stittch Bot keep the classroom nav bar and scroll inside
          // #overlay, not #screen
          if (overlayEl && window.MutationObserver) {
            new MutationObserver(() => {
              if (typeof currentOverlayKind === 'undefined') return;
              if (!(currentOverlayKind === 'aiClass' || currentOverlayKind === 'classAnnouncements')) return;
              const sc = overlayEl.querySelector('.overflow-y-auto');
              if (sc && !sc._navScrollBound) {
                bottomNavLastScroll = Math.max(0, sc.scrollTop);
                attachTaskbarScrollHandler(sc, overlayEl);
              }
            }).observe(overlayEl, { childList: true });
          }
        }

        function attachTaskbarScrollHandler(scrollEl, gapSyncEl){
          if (!scrollEl) return;
          // One listener per scroller (the same element can be handed in more than once).
          scrollEl._navGapEl = gapSyncEl;
          if (scrollEl._navScrollBound) return;
          scrollEl._navScrollBound = true;
          const syncGap = (navHeight) => {
            const g = scrollEl._navGapEl;
            if (g) g.style.bottom = (navHeight - bottomNavOffset) + 'px';
          };
          scrollEl.addEventListener('scroll', () => {
            if (window.innerWidth >= 1100) return;
            const nav = activeBottomNavEl();
            if (!nav) return;
            const navHeight = nav.offsetHeight || 64;
            const st = Math.max(0, scrollEl.scrollTop);
            // A caption growing / folding changes the page height, which makes the browser nudge
            // the scroll position. That is not the person scrolling, so the taskbar stays put.
            if (Date.now() < (window.__navFreezeUntil || 0)) { bottomNavLastScroll = st; return; }
            const delta = st - bottomNavLastScroll;
            bottomNavOffset = Math.min(navHeight, Math.max(0, bottomNavOffset + delta));
            applyBottomNavVisual(nav, bottomNavOffset / navHeight);
            syncGap(navHeight);
            bottomNavLastScroll = st;

            clearTimeout(bottomNavSettleTimer);
            bottomNavSettleTimer = setTimeout(() => {
              const ratio = bottomNavOffset / navHeight;
              if (ratio > 0 && ratio < 1) {
                bottomNavOffset = ratio >= 0.3 ? navHeight : 0;
                applyBottomNavVisual(nav, bottomNavOffset / navHeight);
                syncGap(navHeight);
              }
            }, 140);
          }, { passive: true });
        }

        function toggleBottomNav(){
          const nav = activeBottomNavEl();
          if (!nav) return;
          const navHeight = nav.offsetHeight || 64;
          const isShown = bottomNavOffset < navHeight / 2;
          if (isShown) {
            bottomNavLastScroll = 0;
            clearTimeout(bottomNavSettleTimer);
            bottomNavOffset = navHeight;
            applyBottomNavVisual(nav, 1);
            syncActiveNavGap(navHeight);
          } else {
            resetBottomNav();
          }
        }

        function resetBottomNav(){
          const screenEl = document.getElementById('screen');
          bottomNavOffset = 0;
          bottomNavLastScroll = screenEl ? Math.max(0, screenEl.scrollTop) : 0;
          clearTimeout(bottomNavSettleTimer);
          [document.getElementById('bottom-nav'), document.getElementById('classroom-nav')].forEach(nav => {
            if (nav) {
              applyBottomNavVisual(nav, 0);
              syncActiveNavGap(nav.offsetHeight || 64);
            }
          });
        }

        function retractBottomNav(){
          bottomNavLastScroll = 0;
          clearTimeout(bottomNavSettleTimer);
          const bottomNav = document.getElementById('bottom-nav');
          if (bottomNav) {
            const navHeight = bottomNav.offsetHeight || 64;
            bottomNavOffset = navHeight;
            applyBottomNavVisual(bottomNav, 1);
          }
          const classroomNav = document.getElementById('classroom-nav');
          if (classroomNav) applyBottomNavVisual(classroomNav, 0);
        }

        function stickBarBelow(titleBarId, barId){
          const titleBar = document.getElementById(titleBarId);
          const bar = document.getElementById(barId);
          if (titleBar && bar) bar.style.top = titleBar.offsetHeight + 'px';
        }

        function stickBarsStack(ids){
          const run = () => {
            let offset = 0;
            ids.forEach(id => {
              const el = document.getElementById(id);
              if (!el) return;
              el.style.top = offset + 'px';
              // a title bar that has slid away only keeps its status-bar strip (safe-area padding)
              offset += (el.dataset.tbHide === '1') ? (parseFloat(getComputedStyle(el).paddingTop) || 0) : el.getBoundingClientRect().height;
            });
          };
          window.__stackRun = run;
          run();
          // bar heights change after first paint (late CSS, fonts, split layout), so re-stack
          // or the lower bar sits too far down and covers the first row of the list
          requestAnimationFrame(run);
          setTimeout(run, 250);
          try {
            if (window.__stackRO) window.__stackRO.disconnect();
            if (window.ResizeObserver) {
              window.__stackRO = new ResizeObserver(run);
              ids.forEach(id => { const el = document.getElementById(id); if (el) window.__stackRO.observe(el); });
            }
          } catch (e) {}
        }

        // Opportunities tab: the title bar slides away when scrolling down and returns on scroll up;
        // the search and filter bars slide up to take its place.
        function setupCareerTitlebarHide(){
          const sc = document.getElementById('screen');
          if (!sc || sc._tbHideBound) return;
          sc._tbHideBound = true;
          let last = 0;
          sc.addEventListener('scroll', () => {
            if (window.innerWidth >= 1100) return;
            const bar = document.getElementById('career-titlebar');
            if (!bar) return;
            const y = Math.max(0, sc.scrollTop), dy = y - last;
            let hide = null;
            if (y <= 8) hide = false; else if (dy > 6) hide = true; else if (dy < -6) hide = false;
            if (hide === null) return;
            last = y;
            if ((bar.dataset.tbHide === '1') === hide) return;
            const pad = parseFloat(getComputedStyle(bar).paddingTop) || 0;
            bar.dataset.tbHide = hide ? '1' : '0';
            bar.style.transition = 'transform .22s ease-out';
            bar.style.transform = hide ? 'translateY(-' + Math.max(0, bar.offsetHeight - pad) + 'px)' : 'translateY(0)';
            ['career-searchbar', 'career-filterbar'].forEach(id => {
              const el = document.getElementById(id);
              if (el) el.style.transition = 'top .22s ease-out';
            });
            if (window.__stackRun) window.__stackRun();
          }, { passive: true });
        }

        // Animated Back / Continue bar for step flows. flowBarHTML() draws the bar in the PREVIOUS step's state,
        // then a frame later the observer below switches it to the current step, so CSS springs play:
        // Back slides in/out, Continue stretches, the dot capsule grows, the label crossfades to Finish + check.
        window.__fbPrev = window.__fbPrev || {};
        window.flowBarHTML = function(o){
          const total = o.total, step = o.step, id = o.id;
          const rec = window.__fbPrev[id];
          const prev = (rec && Date.now() - rec.t < 2500) ? rec.s : step;
          window.__fbPrev[id] = { s: step, t: Date.now() };
          const dots = o.counter ? '' : Array.from({ length: total }, (_, i) => `<i class="fb-d${i + 1 <= prev ? ' on' : ''}" style="--i:${i + 1}"></i>`).join('');
          const top = o.counter
            ? `<div class="fb-count">${o.counter}</div>`
            : `<div class="fb-dots" aria-hidden="true"><span class="fb-cap"></span>${dots}</div>`;
          const check = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
          return `<div class="fb" id="fb-${id}" data-step="${prev}" data-to="${step}" data-total="${total}" data-last="${prev === total ? 1 : 0}" style="--t:${total};--s:${prev}">
            ${top}
            <div class="fb-row">
              <button type="button" class="flow-pill flow-pill-back fb-back" onclick="${o.backFn}">Back</button>
              <button type="button" class="flow-pill flow-pill-go fb-go" onclick="${o.goFn}"><span class="fb-lab fb-lab-a">${o.goLabel || 'Continue'}</span><span class="fb-lab fb-lab-b">${check}${o.lastLabel || 'Finish'}</span></button>
            </div>
          </div>`;
        };
        (function(){
          function play(el){
            const to = +el.getAttribute('data-to'); if (!to) return;
            el.removeAttribute('data-to');
            requestAnimationFrame(function(){ requestAnimationFrame(function(){
              el.style.setProperty('--s', to);
              el.setAttribute('data-step', to);
              el.setAttribute('data-last', to === +el.getAttribute('data-total') ? '1' : '0');
              el.querySelectorAll('.fb-d').forEach(function(d, i){ d.classList.toggle('on', i + 1 <= to); });
            }); });
          }
          function scan(root){
            if (!root || root.nodeType !== 1) return;
            if (root.matches && root.matches('.fb[data-to]')) play(root);
            else if (root.querySelectorAll) root.querySelectorAll('.fb[data-to]').forEach(play);
          }
          try {
            new MutationObserver(function(muts){ for (const m of muts) m.addedNodes.forEach(scan); })
              .observe(document.body, { childList: true, subtree: true });
          } catch (e) {}
          scan(document.body);
        })();

        // Bouncy sliding pill for the mobile bottom nav: one blue slider springs from the old tab to the
        // new one (stretch, overshoot, settle) using the same spring as the toggles.
        (function(){
          let last = null, raf = 0;
          const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
          function slide(){
            raf = 0;
            const pill = document.querySelector('#bottom-nav .nav-pill');
            if (!pill) { last = null; return; }
            let sl = pill.querySelector('.nav-slider');
            if (!sl) { sl = document.createElement('span'); sl.className = 'nav-slider'; sl.setAttribute('aria-hidden', 'true'); pill.insertBefore(sl, pill.firstChild); last = null; }
            const on = pill.querySelector('.nav-flat-item.nav-on');
            if (!on) { sl.style.opacity = '0'; last = null; return; }
            const x = on.offsetLeft, w = on.offsetWidth;
            sl.style.opacity = '1';
            if (last && last.x === x && last.w === w && sl.isConnected) return;
            const from = last;
            sl.style.left = x + 'px'; sl.style.width = w + 'px';
            last = { x, w };
            const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!from || reduce || !sl.animate) return;
            const lo = Math.min(from.x, x), hi = Math.max(from.x + from.w, x + w);
            try {
              sl.animate([
                { left: from.x + 'px', width: from.w + 'px', transform: 'scaleY(1)', easing: 'cubic-bezier(.4,0,.2,1)' },
                { left: lo + 'px', width: (hi - lo) + 'px', transform: 'scaleY(.86)', offset: .35, easing: SPRING },
                { left: x + 'px', width: w + 'px', transform: 'scaleY(1)' }
              ], { duration: 520 });
            } catch (e) {}
          }
          window.navPillSlide = function(){ if (!raf) raf = requestAnimationFrame(slide); };
          try {
            new MutationObserver(function(muts){
              for (const m of muts) {
                const t = m.target;
                if (t && t.nodeType === 1 && (m.type === 'childList' || (t.closest && t.closest('#bottom-nav .nav-pill')))) { window.navPillSlide(); return; }
              }
            }).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
          } catch (e) {}
          window.addEventListener('resize', function(){ last = null; window.navPillSlide(); });
          window.addEventListener('load', function(){ window.navPillSlide(); });
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ last = null; window.navPillSlide(); });
        })();

        function navClass(active){
          return `flex-1 flex flex-col items-center relative nav-flat-item ${active ? `nav-on text-[${NAVY}]` : 'text-gray-400'}`;
        }

        // Phones: the Notifications page is a sheet that pulls up from the bottom. This draws (or removes) the dim layer
        // behind it; tapping the dim layer closes the sheet. Desktop never gets a layer (and CSS hides it there too).
        function syncNotifSheetScrim(on){
          try {
            let scrim = document.getElementById('notif-sheet-scrim');
            const ov = document.getElementById('overlay');
            if (on && ov && ov.parentNode) {
              if (!scrim) {
                scrim = document.createElement('div');
                scrim.id = 'notif-sheet-scrim';
                scrim.setAttribute('aria-hidden', 'true');
                scrim.addEventListener('click', function(){ if (typeof closeOverlay === 'function') closeOverlay(); });
                scrim.addEventListener('touchmove', function(e){ e.preventDefault(); }, { passive: false });
                ov.parentNode.insertBefore(scrim, ov);
              }
            } else if (scrim) {
              scrim.remove();
            }
          } catch (e) {}
        }

        let currentOverlayKind = null;
        function updateUtilityNavActive(){
          try {
            // Notifications is a pull-up sheet on phones: the tab underneath stays selected, and the sheet gets its dim layer
            const sheetOn = currentOverlayKind === 'notifications' && window.innerWidth < 1100;
            document.body.classList.remove('notif-nav-float');
            [0, 1, 2, 3, 4].forEach(i => {
              const el = document.getElementById('nav-' + i);
              if (el) el.classList.toggle('nav-on', currentOverlayKind === 'conversation' ? i === 3 : (typeof currentTab !== 'undefined' && currentTab === i));
            });
            syncNotifSheetScrim(sheetOn);
          } catch (e) {}
          const map = {
            'dnav-notif': 'notifications',
            'dcnav-ai': 'aiClass',
            'dcnav-notif': 'classAnnouncements',
          };
          Object.keys(map).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('dnav-active', currentOverlayKind === map[id]);
          });
          try { if (typeof window.wsRailMark === 'function') window.wsRailMark(); } catch (e) {}
          // Messaging + / arrow pill only shows while a chat is open
          document.body.classList.toggle('inbox-chat-open', currentOverlayKind === 'conversation');
          // Settings takes the selected pill from the page buttons while its page is open
          // ...and keeps it for every page inside Settings (Activity, Saved, Blocked, Payments, Help, legal pages...)
          const SETTINGS_KINDS = ['profileMenu', 'profileAnalytics', 'notificationSettings', 'savedItems', 'blockedAccounts', 'payments', 'termsOfService', 'privacyPolicy', 'helpCenter', 'contactUs', 'reportIssue'];
          const want = SETTINGS_KINDS.indexOf(currentOverlayKind) > -1 ? 'dnav-settings' : null;
          document.body.classList.toggle('settings-open', want !== null && window.innerWidth < 1100);
          ['dnav-settings'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('dnav-active', id === want);
          });
          // Notifications is not part of Profile: while it is open, no main tab (Your profile included) shows as selected
          // A chat that is open always counts as Messaging, wherever it was opened from (notification, profile, a link...)
          const inChat = currentOverlayKind === 'conversation';
          if (want || currentOverlayKind === 'notifications' || inChat) {
            if (!window.__dnavSaved) {
              window.__dnavSaved = [0, 1, 2, 3, 4].map(i => 'dnav-' + i).filter(id => { const e = document.getElementById(id); return e && e.classList.contains('dnav-active'); });
            }
            [0, 1, 2, 3, 4].forEach(i => { const e = document.getElementById('dnav-' + i); if (e) e.classList.remove('dnav-active'); });
            if (inChat) { const m = document.getElementById('dnav-3'); if (m) m.classList.add('dnav-active'); }
          } else if (window.__dnavSaved) {
            [0, 1, 2, 3, 4].forEach(i => { const e = document.getElementById('dnav-' + i); if (e) e.classList.remove('dnav-active'); });
            window.__dnavSaved.forEach(id => { const e = document.getElementById(id); if (e) e.classList.add('dnav-active'); });
            window.__dnavSaved = null;
          }
        }

        function updateClassroomNav(){
          const ids = { resources: 'cnav-resources', exams: 'cnav-practice', games: 'cnav-practice' };
          ['cnav-resources','cnav-practice','cnav-ai','cnav-notif'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.className = `flex-1 flex flex-col items-center justify-center nav-flat-item text-gray-400`;
          });
          let activeId = null;
          if (currentOverlayKind === 'aiClass') activeId = 'cnav-ai';
          else if (currentOverlayKind === 'classAnnouncements') activeId = 'cnav-notif';
          else activeId = (typeof classroomAreaTab !== 'undefined' && classroomAreaTab === 'courses') ? null : ids[studySub];
          if (activeId) {
            const el = document.getElementById(activeId);
            if (el) el.className = `flex-1 flex flex-col items-center justify-center nav-flat-item nav-on text-[${NAVY}]`;
          }

          const dIds = { resources: 'dcnav-resources', exams: 'dcnav-practice', games: 'dcnav-practice' };
          ['dcnav-resources','dcnav-practice','dcnav-ai','dcnav-notif'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('dnav-active');
          });
          let dActiveId = null;
          if (currentOverlayKind === 'aiClass') dActiveId = 'dcnav-ai';
          else if (currentOverlayKind === 'classAnnouncements') dActiveId = 'dcnav-notif';
          else dActiveId = dIds[studySub];
          if (dActiveId) {
            const el = document.getElementById(dActiveId);
            if (el) el.classList.add('dnav-active');
          }
          // Inside Resources the top strip (search, bell, New, profile) is not tappable
          const rsShell = document.getElementById('app-shell');
          if (rsShell) rsShell.classList.toggle('ws-resources', dActiveId === 'dcnav-resources');
        }

        function enterClassroomTab(){
          if (currentTab === 2) return;
          currentTab = 2;
          for (let i = 0; i < 5; i++) {
            const el = document.getElementById('nav-' + i);
            if (el) el.className = navClass(i === 2);
            const dEl = document.getElementById('dnav-' + i);
            if (dEl) dEl.className = `dnav-item ${i === 2 ? 'dnav-active' : ''} ${i === 3 ? 'relative' : ''} ${i === 4 ? 'dnav-pill' : ''}`;
          }
          const topBar = document.getElementById('top-bar');
          const bottomNav = document.getElementById('bottom-nav');
          const appShell = document.getElementById('app-shell');
          if (appShell) { appShell.classList.add('classroom-active'); appShell.classList.remove('home-active'); }
          if (topBar) topBar.style.display = 'none';
          if (appShell) appShell.style.paddingTop = '0';
          if (bottomNav) bottomNav.style.display = 'none';
        }

        // ---- Career-start floating pill: dismissed/collapsed state ----
        function careerStartPillDismissedKey(){
          const uid = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
          return uid ? `career-start-pill-dismissed-v3:${uid}` : null;
        }
        function isCareerStartPillDismissed(){
          try {
            const key = careerStartPillDismissedKey();
            return !!key && localStorage.getItem(key) === '1';
          } catch (e) { return false; }
        }
        function markCareerStartPillDismissed(){
          try {
            const key = careerStartPillDismissedKey();
            if (key) localStorage.setItem(key, '1');
          } catch (e) {  }
          const pill = document.getElementById('career-start-pill');
          if (pill) pill.classList.remove('visible');
        }

        function isCareerStartPillCollapsed(){
          try { return localStorage.getItem('career-start-pill-collapsed') === '1'; } catch (e) { return false; }
        }
        function setCareerStartPillCollapsed(collapsed){
          const pill = document.getElementById('career-start-pill');
          if (pill) pill.classList.toggle('collapsed', collapsed);
          try { localStorage.setItem('career-start-pill-collapsed', collapsed ? '1' : '0'); } catch (e) {  }
        }
        function toggleCareerStartPillCollapsed(){
          const pill = document.getElementById('career-start-pill');
          setCareerStartPillCollapsed(!(pill && pill.classList.contains('collapsed')));
        }
        function handleCareerStartPillClick(){
          const pill = document.getElementById('career-start-pill');
          if (pill && pill.classList.contains('collapsed')) { setCareerStartPillCollapsed(false); return; }
          openCareerStartForm();
        }

        const classroomNoBackKinds = ['classAnnouncements', 'aiClass'];

        function morphPlusIcon(id, toPlus){
          const el = document.getElementById(id);
          if (!el) return;
          const wantPlus = toPlus !== false;
          el.classList.toggle('is-plus', !wantPlus);
          void el.offsetWidth;
          requestAnimationFrame(() => {
            el.classList.toggle('is-plus', wantPlus);
          });
        }

        // Every "+" with the morph animation replays the pop-in every few seconds, not only on tap.
        const PULSING_PLUS_ICON_IDS = ['topbar-create-icon', 'dnav-create-icon', 'collab-create-plus-icon'];
        setInterval(() => {
          // No spinning plus while the loading skeleton is on screen (the shell is boot-locked)
          if (document.querySelector('#app-shell.boot-locked')) return;
          PULSING_PLUS_ICON_IDS.forEach(id => morphPlusIcon(id));
        }, 3000);

        // Desktop "+ New" button: same spin as the mobile plus, replayed every 5 seconds
        function spinDeskPlus(){
          const el = document.getElementById('dtop-new-icon');
          if (!el) return;
          el.classList.remove('dtop-plus-spin'); void el.offsetWidth; el.classList.add('dtop-plus-spin');
        }
        setInterval(spinDeskPlus, 5000);

        let cachedHomeFeedNode = null;
        let cachedProfileScreenNode = null;

        // Post actions (delete, save/unsave, repost/un-repost, create) can happen while the Home
        // or Profile tab is cached-but-off-screen (see switchTab below) --
        function invalidateFeedAndProfileCaches(){
          cachedHomeFeedNode = null;
          cachedProfileScreenNode = null;
          // Also forget the fingerprint of whatever was last painted into the profile posts grid,
          // otherwise a coincidentally-matching key (e.g. both accounts happen to have zero posts)
          if (typeof lastRenderedProfileGridKey !== 'undefined') lastRenderedProfileGridKey = null;
        }

        // ---- Tab switching ----
        // Desktop: the page panel eases in when you change tabs (see .pg-in in styles.css)
        function deskPageAnim(){
          if (window.innerWidth < 1100) return;
          const sc = document.getElementById('screen');
          if (!sc) return;
          sc.classList.remove('pg-in'); void sc.offsetWidth; sc.classList.add('pg-in');
        }
        // Tapping Home while already on the Home feed: jump to the top and refresh it, like pulling down.
        function homeTabTap(){
          try {
            const onFeed = currentTab === 0 && !currentOverlayKind && document.getElementById('feed-list');
            const shell = document.getElementById('app-shell');
            if (onFeed && !(shell && (shell.classList.contains('boot-locked') || shell.classList.contains('ws-locked')))) {
              scrollPageToTop();
              if (typeof startHomeFeedRefresh === 'function') startHomeFeedRefresh();
              return;
            }
          } catch (e) {}
          switchTab(0);
        }
        // Scrolls whatever is actually scrolling the page to the top: #screen, any scrollable parent
        // (some tabs, e.g. Messaging on phones, let #screen overflow and a parent does the scrolling), and the window.
        function scrollPageToTop(){
          const seen = new Set();
          const go = function(el){
            if (!el || seen.has(el)) return; seen.add(el);
            try { el.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { el.scrollTop = 0; }
          };
          const scr = document.getElementById('screen');
          go(scr);
          let p = scr ? scr.parentElement : null;
          while (p && p !== document.body && p !== document.documentElement) {
            const oy = getComputedStyle(p).overflowY;
            if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) go(p);
            p = p.parentElement;
          }
          go(document.scrollingElement);
        }
        // Tapping Opportunities / Messaging / Profile while already on that tab: smooth-scroll to the top
        // (same as Home, just without the refresh). From any other tab it switches as usual.
        function tabTap(n){
          try {
            const onTab = currentTab === n && !currentOverlayKind;
            const shell = document.getElementById('app-shell');
            const locked = shell && (shell.classList.contains('boot-locked') || shell.classList.contains('ws-locked'));
            if (onTab && !locked) {
              scrollPageToTop();
              try { if (window.haptic) window.haptic('light'); } catch (e) {}
              return;
            }
          } catch (e) {}
          switchTab(n);
        }
        function switchTab(n, fromPopState) {
          if (typeof courseQuizLeaveGuard === 'function' && courseQuizLeaveGuard(function(){ switchTab(n, false); }, fromPopState)) return;
          try { if (n !== currentTab) deskPageAnim(); } catch (e) {}
          // A pull-up sheet (Notice Board) that is still open must never swallow a tab tap: close it, then go to the tab
          try { if (document.getElementById('nb-sheet-wrap') && typeof closeNoticeBoardSheet === 'function') closeNoticeBoardSheet(fromPopState); } catch (e) {}
          // Tabs are locked while the Home skeleton is still loading after login/sign-up
          const lockedShell = document.getElementById('app-shell');
          if (lockedShell && lockedShell.classList.contains('boot-locked') && n !== 0) return;
          // Workspace skeleton on screen: nav is frozen until it finishes loading
          if (lockedShell && lockedShell.classList.contains('ws-locked') && n !== currentTab) return;
          // Leaving mid-flashcards: end the session right away so the tapped page shows immediately
          try {
            const fm = document.getElementById('flashModal');
            if (fm && !fm.classList.contains('hidden') && typeof closeFlashModal === 'function') closeFlashModal(true);
          } catch (e) {}
          autoSaveEditProfileDraft();
          const prevTab = typeof currentTab !== 'undefined' ? currentTab : null;
          if (prevTab === 0 && n !== 0) {
            const leavingScreenEl = document.getElementById('screen');
            const feedRoot = leavingScreenEl ? leavingScreenEl.firstElementChild : null;
            if (feedRoot && feedRoot.querySelector('#feed-list')) {
              // Detaching the feed root (below) doesn't stop an autoplaying video's sound by itself
              feedRoot.querySelectorAll('video').forEach(function(el){
                try { el.pause(); } catch(e){}
              });
              if (typeof feedVideoObserver !== 'undefined' && feedVideoObserver) {
                feedVideoObserver.disconnect();
                feedVideoObserver = null;
              }
              cachedHomeFeedNode = feedRoot;
              feedRoot.remove();
            } else {
              cachedHomeFeedNode = null;
            }
          }
          if (prevTab === 4 && n !== 4) {
            const leavingScreenEl = document.getElementById('screen');
            const profileRoot = leavingScreenEl ? leavingScreenEl.firstElementChild : null;
            if (profileRoot && profileRoot.id === 'profile-screen-root' && profileRoot.querySelector('#profile-tab-content')) {
              cachedProfileScreenNode = profileRoot;
              profileRoot.remove();
            } else {
              cachedProfileScreenNode = null;
            }
          }
          if (n === 2 && typeof overlayReturnTo !== 'undefined' && overlayReturnTo
              && typeof currentOverlayKind !== 'undefined' && classroomNoBackKinds.includes(currentOverlayKind)) {
            const target = overlayReturnTo;
            overlayReturnTo = null;
            openOverlay(target);
            return;
          }
          if (n !== 2 && typeof studyFabMenuOpen !== 'undefined') {
            studyFabMenuOpen = false;
            if (typeof studyFabScrollCleanup === 'function') { studyFabScrollCleanup(); studyFabScrollCleanup = null; }
          }
          currentTab = n;
          // The Workspace (tab 2) and every course page wear the warm cream and brown theme; every other tab keeps the usual look
          if (typeof window.wsWarmSync === 'function') window.wsWarmSync(); else document.body.classList.toggle('ws-warm', n === 2);
          try { document.body.setAttribute('data-tab', String(n)); } catch (e) {}
          // closeOverlay lives in overlays.js, loaded after core.js
          if (typeof closeOverlay === 'function') closeOverlay(fromPopState);
          if (n === 0 || n === 4) {
            morphPlusIcon('topbar-create-icon');
            morphPlusIcon('dnav-create-icon');
          }
          for (let i = 0; i < 5; i++) {
            const el = document.getElementById('nav-' + i);
            if (el) el.className = navClass(i === n);
            const dEl = document.getElementById('dnav-' + i);
            if (dEl) dEl.className = `dnav-item ${i === n ? 'dnav-active' : ''} ${i === 3 ? 'relative' : ''} ${i === 4 ? 'dnav-pill' : ''}`;
          }

          const isClassroom = n === 2;
          const isInbox = n === 3;
          const isJobs = n === 1;
          const isProfile = n === 4;
          const topBar = document.getElementById('top-bar');
          const bottomNav = document.getElementById('bottom-nav');
          const classroomNav = document.getElementById('classroom-nav');
          const appShell = document.getElementById('app-shell');
          if (appShell) appShell.classList.toggle('classroom-active', isClassroom);
          if (appShell) appShell.classList.toggle('home-active', n === 0);
          if (appShell) appShell.classList.toggle('msg-active', n === 3);
          if (topBar) topBar.style.display = (isClassroom || isInbox || isJobs || isProfile) ? 'none' : '';
          if (appShell) appShell.style.paddingTop = (isClassroom || isInbox || isJobs || isProfile) ? '0' : 'var(--top-safe-pad)';
          if (bottomNav) bottomNav.style.display = isClassroom ? 'none' : '';
          if (bottomNav) bottomNav.classList.add('nav-bare');
          if (classroomNav) classroomNav.style.display = 'none';

          const screenEl = document.getElementById('screen');
          if (screenEl) {
            if (!isJobs && screenEl._careerScrollHandler) {
              screenEl.removeEventListener('scroll', screenEl._careerScrollHandler);
              screenEl._careerScrollHandler = null;
            }
            screenEl.scrollTop = 0;
            if (!isClassroom) screenEl.style.position = '';
          }
          resetTopBar();
          resetBottomNav();

          try {
          if (n === 0) {
            const homeScreenEl = document.getElementById('screen');
            if (cachedHomeFeedNode && homeScreenEl) {
              homeScreenEl.innerHTML = '';
              homeScreenEl.appendChild(cachedHomeFeedNode);
              cachedHomeFeedNode = null;
              if (typeof setupFeedVideoAutoplay === 'function') setupFeedVideoAutoplay(document.getElementById('feed-list'));
            } else if (!document.getElementById('feed-list')) {
              // Only build the feed from scratch when it isn't already sitting on screen
              renderFeed();
            }
            Promise.all([
              loadRemotePosts().then(async (postsChanged) => {
                await loadPostInteractions();
                return postsChanged;
              }),
              loadRemoteGlimpses(),
            ]).then(([postsChanged, glimpsesChanged]) => {
              if (currentTab === 0 && (postsChanged || glimpsesChanged) && typeof patchFeedInPlace === 'function') patchFeedInPlace();
            });
          }
          else if (n === 1) { renderJobMarket(); if (typeof loadOpportunitiesRemote === 'function') loadOpportunitiesRemote().then(() => { if (currentTab === 1) { const content = document.getElementById('jobs-content'); if (content) content.innerHTML = jobsContent(); } }); }
          else if (n === 2) renderClassroomWithLoading();
          else if (n === 3) { renderInboxTab(); loadIncomingConnectionRequests(); loadMyAcceptedIncomingRequests(); loadMyAcceptedOutgoingRequests(); loadMyPendingOutgoingRequests(); if (typeof refreshNetworkCount === 'function') refreshNetworkCount(); if (typeof reconcileUnreadMessages === 'function') reconcileUnreadMessages(); if (typeof reconcileConvoOrder === 'function') reconcileConvoOrder(); if (typeof refreshAllContactPhotos === 'function') refreshAllContactPhotos(); }
          else {
            const profileScreenEl = document.getElementById('screen');
            if (cachedProfileScreenNode && profileScreenEl) {
              profileScreenEl.innerHTML = '';
              profileScreenEl.appendChild(cachedProfileScreenNode);
              cachedProfileScreenNode = null;
              if (typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
            } else {
              renderProfile();
            }
            if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
          }
          } catch (e) { console.warn('Switching tab failed part-way:', e); }

          applyDefaultRightPanel(n);
          // Safety net: if a render got skipped or threw, the old tab's screen can stay on
          // (e.g. Home highlighted but the inbox showing). Fix the screen to match the tab.
          ensureScreenMatchesTab(n);
          try { if (prevTab !== null && prevTab !== n) tabSlideAnim(prevTab, n); } catch (e) {}
          if (typeof tabHistorySync === 'function') tabHistorySync(n, fromPopState);
        }

        // Phones: the new page slides in from the side it sits on in the bottom nav
        // (Feed, Opportunities, Workspace, Messaging, Profile = left to right).
        function tabSlideAnim(from, to){
          if (window.innerWidth >= 1100) return;
          try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
          const sc = document.getElementById('screen');
          if (!sc) return;
          sc.classList.remove('tab-slide-from-right', 'tab-slide-from-left');
          void sc.offsetWidth;
          sc.classList.add(to > from ? 'tab-slide-from-right' : 'tab-slide-from-left');
          clearTimeout(sc._tabSlideT);
          sc._tabSlideT = setTimeout(function(){ sc.classList.remove('tab-slide-from-right', 'tab-slide-from-left'); }, 420);
        }

        // Marker elements that only exist while a given tab's screen is painted.
        function screenShowsTab(n){
          const s = document.getElementById('screen');
          if (!s) return true;
          const hasInbox = !!s.querySelector('#inbox-titlebar, #inbox-list');
          const hasProfile = !!s.querySelector('#profile-screen-root');
          const hasFeed = !!s.querySelector('#feed-list, .feed-skeleton, [data-feed-skeleton]');
          if (n === 3) return hasInbox;
          if (n === 4) return hasProfile;
          if (n === 0) return !hasInbox && !hasProfile;
          if (n === 1 || n === 2) return !hasInbox && !hasProfile && !hasFeed;
          return true;
        }

        let ensureScreenTimer = null;
        function ensureScreenMatchesTab(n){
          // Check now and again shortly after, to also catch late async paints from other tabs.
          const check = function(){
            if (typeof currentTab === 'undefined' || currentTab !== n) return;
            if (screenShowsTab(n)) return;
            try {
              const s = document.getElementById('screen');
              if (n === 0) { if (typeof renderFeed === 'function') renderFeed(); }
              else if (n === 1) { if (typeof renderJobMarket === 'function') renderJobMarket(); }
              else if (n === 3) { if (typeof renderInboxTab === 'function') renderInboxTab(); }
              else if (n === 4) { if (s && typeof profileScreenHTML === 'function') s.innerHTML = profileScreenHTML(); }
            } catch (e) { console.warn('Repainting the current tab failed:', e); }
          };
          check();
          if (ensureScreenTimer) clearTimeout(ensureScreenTimer);
          ensureScreenTimer = setTimeout(function(){ ensureScreenTimer = null; check(); }, 700);
        }

        function applyDefaultRightPanel(n){
          if (window.innerWidth < 1100) return;
          if (n === 0) openRightPanel('discover');
          else if (n === 1) openRightPanel('jobplan');
          else if (n === 2) openRightPanel('notes');
          else if (n === 3) openRightPanel('profile', false);
          else if (n === 4) openRightPanel('profile');
        }

        let classroomLoadToken = 0;
        // Set on a fresh login/signup (see authEnterApp) and cleared the first time the classroom
        // finishes loading
        let classroomNeedsLoadingAnimation = true;

        // ---- Classroom loading transition + leave-class modal ----
        function classroomSkelHelpers(){
          const b = (w, h, extra) => `<div class="sk" style="width:${w};height:${h}px;${extra || ''}"></div>`;
          const circ = () => `<div class="ws-circ" aria-hidden="true" style="visibility:hidden;"></div>`;
          const tool = `<div class="ws-tool" style="pointer-events:none;"><span class="i">${b('22px', 22, 'border-radius:7px;')}</span>${b('64%', 13)}</div>`;
          return { b, circ, tool };
        }
        function classroomHomeSkeletonInner(){
          const { b, circ, tool } = classroomSkelHelpers();
          // Phones: the same markup as the real home (built by workspace.js), so nothing is displaced
          let mob = '';
          try { if (typeof window.wsHomeSkeletonHTML === 'function') mob = window.wsHomeSkeletonHTML(); } catch (e) { mob = ''; }
          if (mob && window.innerWidth < 1100) return `<div class="ws-page sk-ws-page sk-ws-exact" style="padding-bottom:0;overflow:hidden;height:100%;box-sizing:border-box;">${mob}</div>`;
          return `<div class="ws-page sk-ws-page" style="padding-bottom:0;overflow:hidden;height:100%;box-sizing:border-box;">
            <div class="ws-hdr ws-hdr-s ws-hdr-home">
              ${circ()}
              <div class="ws-hdr-t" style="display:flex;justify-content:center;">${b('120px', 22, 'border-radius:8px;')}</div>
              ${circ()}
            </div>
            ${b('52%', 32, 'margin:6px 0 8px;border-radius:10px;')}
            ${b('46%', 12, 'margin-bottom:16px;')}
            ${b('58%', 18, 'margin:22px 0 10px;border-radius:8px;')}
            <div class="ws-card ws-cont" style="pointer-events:none;">
              <div class="r">
                <div style="flex:1;min-width:0;">${b('42%', 15, 'margin-bottom:8px;')}${b('68%', 12)}</div>
                ${b('40px', 40, 'border-radius:50%;flex-shrink:0;')}
              </div>
              <div class="ws-acts">
                <div style="padding:11px 0;display:flex;justify-content:center;">${b('20px', 16)}</div>
                <div style="padding:11px 0;display:flex;justify-content:center;border-left:1px solid var(--ws-line);">${b('20px', 16)}</div>
                <div style="padding:11px 0;display:flex;justify-content:center;border-left:1px solid var(--ws-line);">${b('20px', 16)}</div>
              </div>
            </div>
            ${b('36%', 18, 'margin:22px 0 10px;border-radius:8px;')}
            <div class="ws-tools">${tool}${tool}${tool}${tool}${tool}${tool}</div>
          </div>`;
        }
        function classroomLoadingMarkup(){
          const { b } = classroomSkelHelpers();
          return `
            <div id="classroom-loading-overlay" class="classroom-slide-cover sk-ws-cover" aria-busy="true" aria-label="Loading workspace">
              ${classroomHomeSkeletonInner()}
              <div class="ws-dock sk-ws-dock" aria-hidden="true">
                <button type="button" tabindex="-1" disabled>${b('24px', 24, 'border-radius:8px;')}</button>
                <button type="button" tabindex="-1" disabled>${b('24px', 24, 'border-radius:8px;')}</button>
                <button type="button" tabindex="-1" disabled>${b('24px', 24, 'border-radius:8px;')}</button>
              </div>
            </div>`;
        }
        // Desktop: the skeleton covers the whole app (top strip with profile, labelled left menu, page), not just the page.
        // Shell pieces come from stitchDeskSkel (index.html); the page below is built from the same classes and
        // order as the real Workspace home (homeDesk in workspace.js): greeting + Challenge Arena / Practice tests, four stat cards,
        // the continue card, Practice and focus beside Recently added, "What would you like to do?" actions, recent files and past chats.
        function classroomDeskCoverHTML(){
          const { b } = classroomSkelHelpers();
          const D = window.stitchDeskSkel;
          const np = 'pointer-events:none;';
          const row = `<div class="wd-row" style="${np}">${b('42px', 42, 'border-radius:13px;flex-shrink:0;')}<div class="wd-row-t">${b('52%', 15, 'margin-bottom:6px;')}${b('38%', 12)}</div></div>`;
          const stat = `<div class="wd-stat" style="${np}"><div class="wd-stat-t">${b('46%', 14)}</div>${b('34%', 38, 'margin-top:14px;border-radius:10px;')}${b('58%', 13, 'margin-top:8px;')}</div>`;
          const pill = `<div class="wd-pill" style="${np}">${b('20px', 20, 'border-radius:6px;')}${b('62%', 15)}</div>`;
          const link = (w) => `<span style="display:inline-flex;align-items:center;gap:8px;">${b('16px', 16, 'border-radius:5px;')}${b(w, 13)}</span>`;
          const act = `<div class="wd-act" style="${np}">${b('30px', 30, 'border-radius:9px;flex-shrink:0;')}<div class="wd-act-t">${b('62%', 17, 'margin-bottom:5px;')}${b('80%', 13)}</div>${b('18px', 18, 'border-radius:6px;flex-shrink:0;')}</div>`;
          const cardH = (t, s, a) => `<div class="wd-card-h"><div style="flex:1;">${b(t, 25, 'border-radius:8px;')}${b(s, 14, 'margin-top:5px;')}</div>${b(a, 14, 'margin-top:4px;')}</div>`;
          // Same header the real Workspace home draws (ws-hdr ws-hdr-s ws-hdr-home + ws-crumb), so its position comes from the same CSS and can never drift.
          // The bell is kept (hidden) because it is what gives the real header its 42px height.
          const hdr = `<div class="ws-hdr ws-hdr-s ws-hdr-home"><div class="ws-crumb">${b('72px', 14)}<i>|</i>${b('62px', 14)}</div><div class="ws-circ" aria-hidden="true" style="visibility:hidden;"></div></div>`;
          const main = `<div class="skd-main"><div class="ws-page sk-ws-page" style="padding-bottom:0;overflow:hidden;height:100%;box-sizing:border-box;">
            ${hdr}
            <div class="ws-dsk-only wd">
            <div class="wd-top"><div style="flex:1;">${b('36%', 44, 'border-radius:12px;')}${b('30%', 15, 'margin-top:10px;')}</div><div style="display:flex;gap:10px;">${b('172px', 50, 'border-radius:16px;')}${b('160px', 50, 'border-radius:16px;')}</div></div>
            <div class="wd-stats">${stat}${stat}${stat}${stat}</div>
            <div class="wd-two wd-one">
              <div class="wd-card wd-cont wd-flowcard wd-fcard" style="${np}">
                <div class="wd-cont-r"><div style="flex:1;">${b('38%', 32, 'border-radius:10px;')}${b('34%', 14, 'margin-top:8px;')}</div>${b('118px', 44, 'border-radius:16px;flex-shrink:0;')}</div>
                ${b('34%', 15, 'margin:26px 0 12px;')}
                <div class="wd-pills">${pill.repeat(15)}</div>
              </div>
            </div>
            <div class="wd-two wd-two-eq wd-pair">
              <div class="wd-card wd-fcard" style="${np}">${cardH('48%', '62%', '0px')}${row}${row}${row}</div>
              <div class="wd-card wd-fcard" style="${np}">${cardH('48%', '62%', '62px')}${row}${row}${row}${row}</div>
            </div>
            <div class="wd-two wd-one wd-chats">
              <div class="wd-card wd-fcard" style="${np}">${cardH('40%', '70%', '72px')}${row}${row}${row}</div>
            </div>
            </div>
          </div></div>`;
          return `<div id="classroom-desk-cover" class="skd-wrap sk-ws-desk" aria-busy="true" aria-label="Loading workspace">${D.top('ws')}${D.rail('ws')}${main}</div>`;
        }
        function showClassroomDeskCover(){
          if (!(window.matchMedia && window.matchMedia('(min-width:1100px)').matches)) return;
          let el = document.getElementById('classroom-desk-cover'); if (el) el.remove();
          document.body.insertAdjacentHTML('beforeend', classroomDeskCoverHTML());
        }
        function hideClassroomDeskCover(){
          const el = document.getElementById('classroom-desk-cover'); if (!el) return;
          el.classList.add('out'); setTimeout(() => { if (el.isConnected) el.remove(); }, 400);
        }

        function renderClassroomWithLoading() {
          // Only the first entry into Classroom this session gets the spin-up animation
          if (!classroomNeedsLoadingAnimation) {
            studyFabMenuOpen = false;
            if (typeof studyFabScrollCleanup === 'function') { studyFabScrollCleanup(); studyFabScrollCleanup = null; }
            renderStudy();
            morphPlusIcon('study-fab-icon');
            const classroomNav = document.getElementById('classroom-nav');
            if (classroomNav && currentTab === 2) classroomNav.style.display = '';
            return;
          }

          const screenEl = document.getElementById('screen');
          if (!screenEl) return;
          const myToken = ++classroomLoadToken;

          screenEl.style.position = 'relative';
          screenEl.innerHTML = classroomLoadingMarkup();
          showClassroomDeskCover();
          const wsLockShell = document.getElementById('app-shell');
          if (wsLockShell) wsLockShell.classList.add('ws-locked');

          let dots = 0;
          const dotTimer = setInterval(() => {
            const el = document.getElementById('classroom-loading-text');
            if (!el || myToken !== classroomLoadToken) { clearInterval(dotTimer); return; }
            dots = (dots + 1) % 4;
            el.textContent = 'Loading workspace' + '.'.repeat(dots);
          }, 350);

          const CLASSROOM_LOAD_MS = 5000; 
          setTimeout(() => {
            clearInterval(dotTimer);
            const wsUnlockShell = document.getElementById('app-shell');
            if (wsUnlockShell) wsUnlockShell.classList.remove('ws-locked');
            if (!(myToken === classroomLoadToken && currentTab === 2)) hideClassroomDeskCover();
            if (myToken === classroomLoadToken && currentTab === 2) {
              classroomNeedsLoadingAnimation = false;
              revealClassroom(myToken);
            }
          }, CLASSROOM_LOAD_MS);
        }

        function revealClassroom(token) {
          const screenEl = document.getElementById('screen');
          if (!screenEl || token !== classroomLoadToken) return;

          studyFabMenuOpen = false;
          if (typeof studyFabScrollCleanup === 'function') { studyFabScrollCleanup(); studyFabScrollCleanup = null; }
          renderStudy();
          morphPlusIcon('study-fab-icon');

          const classroomNav = document.getElementById('classroom-nav');
          if (classroomNav) classroomNav.style.display = 'none';

          if (window.matchMedia && window.matchMedia('(min-width:1100px)').matches) { screenEl.style.position = ''; hideClassroomDeskCover(); return; }

          screenEl.style.position = 'relative';
          screenEl.style.overflowX = 'hidden';   // the cover slides out sideways: no sideways scrollbar flicker
          screenEl.insertAdjacentHTML('afterbegin', classroomLoadingMarkup());
          const overlay = document.getElementById('classroom-loading-overlay');
          if (!overlay) return;

          void overlay.offsetWidth;
          let done = false;
          const finishReveal = () => {
            if (done) return; done = true;
            overlay.remove();
            screenEl.style.position = '';
            screenEl.style.overflowX = '';
            if (classroomNav && currentTab === 2) classroomNav.style.display = '';
          };
          // Only the cover's own slide ends the reveal. Anything inside the skeleton that finishes a
          // transition bubbles up here too, and it used to remove the cover half way through the slide.
          overlay.addEventListener('transitionend', (e) => { if (e.target === overlay && e.propertyName === 'transform') finishReveal(); });
          // The page behind was just built in this same frame. Wait until the cover has been painted once
          // (two frames) so the slide starts on a free frame and runs smoothly from its first pixel.
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!overlay.isConnected) return;
            overlay.classList.add('slide-out');
          }));
          setTimeout(finishReveal, 1100);
        }

        let leaveClassModalAction = null; 
        function openLeaveClassModal(action, title, message, icon){
          leaveClassModalAction = typeof action === 'function' ? action : function(){ switchTab(0); };
          const modal = document.getElementById('leaveClassModal');
          const titleEl = document.getElementById('leaveClassModalTitle');
          const messageEl = document.getElementById('leaveClassModalMessage');
          const iconEl = document.getElementById('leaveClassModalIcon');
          if (titleEl) titleEl.textContent = title || 'Leave this space?';
          if (messageEl) messageEl.textContent = message || "You'll be removed from this space and its materials until you rejoin.";
          if (iconEl) iconEl.innerHTML = IconBold(icon || 'back', 'w-5 h-5');
          // Same two pills as the sign-out sheet: grey dismiss, black confirm.
          const yesBtn = document.getElementById('leaveClassModalConfirmBtn');
          const noBtn = document.getElementById('leaveClassModalCancelBtn');
          const isCancel = /^cancel/i.test(title || '');
          const isDelete = icon === 'trash' || /^(delete|remove)/i.test(title || '');
          if (yesBtn) yesBtn.textContent = isCancel ? 'Cancel enrollment' : isDelete ? 'Delete' : 'Leave';
          if (noBtn) noBtn.textContent = isCancel ? 'Keep' : 'Cancel';
          if (modal) modal.classList.remove('hidden');
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeLeaveClassModal(fromPopState));
        }

        function closeLeaveClassModal(fromPopState){
          const modal = document.getElementById('leaveClassModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }

        function confirmLeaveClassroomYes(){
          closeLeaveClassModal();
          const action = leaveClassModalAction;
          leaveClassModalAction = null;
          if (action) action();
        }


// Register the service worker as soon as the page loads (not only when push setup runs) so
// profile pictures and other media get cached on first view and keep showing offline
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// ---- Offline handling ----
// Calls, Challenge Arena and Stittch Bot need internet. Practice and flashcards work offline.
const NEEDS_INTERNET_MSG = 'Connect to the Internet to be able to use this service';
function isDeviceOffline(){
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}
// Puts the message in the notification panel (and a quick toast), without spamming on every tap.
function notifyNeedsInternet(){
  try {
    if (typeof addNotif === 'function') {
      addNotif({ id: 'needs-internet-' + Math.floor(Date.now() / 60000), type: 'info', icon: 'bell', iconBg: 'bg-blue-50', iconClass: 'text-blue-600', name: 'No Internet connection', message: NEEDS_INTERNET_MSG });
    }
  } catch (e) {}
  try {
    if (typeof pushInAppNotification === 'function') pushInAppNotification('No Internet connection', NEEDS_INTERNET_MSG);
  } catch (e) {}
}
// Returns true (and notifies) when offline, so callers can simply `if (blockIfOffline()) return;`
function blockIfOffline(){
  if (!isDeviceOffline()) return false;
  notifyNeedsInternet();
  return true;
}
let offlineWasDown = false;
let offlineRealCheckBusy = false;
async function pingReachable(){
  if (navigator.onLine === false) return false;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const res = await fetch('/offline.html?ping=' + Date.now(), { method: 'HEAD', cache: 'no-store', signal: ctl.signal });
    clearTimeout(t);
    return !!res;
  } catch (e) { return false; }
}
async function realOfflineCheck(){
  if (offlineRealCheckBusy) return;
  offlineRealCheckBusy = true;
  let reachable = false;
  try { reachable = await pingReachable(); } catch (e) { reachable = false; }
  offlineRealCheckBusy = false;
  if (reachable && offlineWasDown && typeof feedMediaSweepFailed === 'function') feedMediaSweepFailed();
  offlineWasDown = !reachable;
}
function updateOfflineOverlay(){ realOfflineCheck(); }
setInterval(function(){ if (!document.hidden) realOfflineCheck(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) realOfflineCheck(); });
window.addEventListener('online', () => { realOfflineCheck(); });

// ---- Pull-up panels: grey icons + slow slide-down when you tap the empty space ----
// (1) Red or blue icons on bottom panels turn grey. White icons on coloured buttons keep their colour.
// (2) Tapping outside a panel now slides it down slowly and fades the dim before closing.
(function sheetPolish(){
  var GREY = '#6b7280';
  var GREY_BG = 'rgba(107,114,128,0.16)';
  var CLOSE_MS = 450;
  var EASE = 'cubic-bezier(0.32,0.72,0,1)';

  function parseColor(str){
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?/.exec(str || '');
    if (!m) return null;
    var a = 1;
    if (m[4] != null) a = m[4].indexOf('%') > -1 ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a: a };
  }
  // Blue family (hue ~190-265, incl. navy/royal/sky) or red family (hue ~340-18). minSat keeps greys/whites out
  // (higher for icon colours, lower for the pale tinted circles behind icons).
  function isBlueOrRed(c, minSat, minChroma){
    if (!c || c.a < 0.2) return false;
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    var sat = max === 0 ? 0 : d / max;
    if (sat < minSat || d * 255 < minChroma) return false;   // too grey (cool greys like gray-800 stay as they are)
    var h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return h <= 18 || h >= 340 || (h >= 190 && h <= 265);
  }

  var PANEL_SEL = '.confirm-sheet,.convo-sheet,.share-sheet-panel,.rounded-t-3xl,[id^="comment-sheet-panel-"],[style*="border-radius"][style*="px 0 0"]';
  function inPanel(el){
    for (var n = el, i = 0; n && n.nodeType === 1 && i < 14; n = n.parentElement, i++) {
      if (n.matches && n.matches(PANEL_SEL)) return true;
    }
    return false;
  }
  function keepsColour(svg){
    var host = svg.closest ? svg.closest('button,[onclick]') : null;
    var oc = host && host.getAttribute('onclick');
    return !!(oc && /like|react|vote/i.test(oc));                 // liked / reacted state stays coloured
  }
  function greyOne(svg){
    if (svg.__greyed || keepsColour(svg)) return;
    var c = parseColor(getComputedStyle(svg).color);
    if (!isBlueOrRed(c, 0.25, 40)) return;
    svg.__greyed = true;
    svg.style.setProperty('color', GREY, 'important');
    // tinted round badge behind the icon (e.g. light-red circle) -> neutral grey tint
    var w = svg.parentElement;
    for (var i = 0; w && i < 3; w = w.parentElement, i++) {
      if (w.matches && w.matches(PANEL_SEL)) break;
      var cs = getComputedStyle(w);
      var bg = parseColor(cs.backgroundColor);
      if (bg && bg.a > 0.02) {
        var r = w.getBoundingClientRect();
        if (r.width <= 80 && r.height <= 80 && isBlueOrRed({ r: bg.r, g: bg.g, b: bg.b, a: 1 }, 0.08, 20)) {
          w.style.setProperty('background-color', GREY_BG, 'important');
          w.style.setProperty('color', GREY, 'important');
        }
        break;
      }
    }
  }
  function greyIn(root){
    if (!root || root.nodeType !== 1) return;
    var svgs = [];
    if (root.tagName && root.tagName.toLowerCase() === 'svg') svgs.push(root);
    else if (root.querySelectorAll) svgs = Array.prototype.slice.call(root.querySelectorAll('svg'));
    if (!svgs.length) return;
    if (inPanel(root)) { svgs.forEach(greyOne); return; }
    // root itself is not in a panel -- but it may contain panels
    if (root.querySelectorAll) {
      var panels = root.querySelectorAll(PANEL_SEL);
      for (var i = 0; i < panels.length; i++) {
        var ss = panels[i].querySelectorAll('svg');
        for (var j = 0; j < ss.length; j++) greyOne(ss[j]);
      }
    }
  }

  var queue = new Set(), scheduled = false;
  function flush(){
    scheduled = false;
    var items = Array.from(queue); queue.clear();
    items.forEach(function(n){ if (n.isConnected) greyIn(n); });
  }
  function start(){
    greyIn(document.body);
    new MutationObserver(function(muts){
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) if (added[j].nodeType === 1) queue.add(added[j]);
      }
      if (queue.size && !scheduled) { scheduled = true; requestAnimationFrame(flush); }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  // ---- slow slide-down when tapping the dimmed empty space ----
  function looksLikeBackdrop(el){
    if (!el || el.nodeType !== 1 || !el.hasAttribute('onclick')) return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
    var c = parseColor(cs.backgroundColor);
    if (!c || c.a < 0.05 || c.r > 60 || c.g > 60 || c.b > 60) return false;   // must be a dark dim
    var r = el.getBoundingClientRect();
    return r.width >= 280 && r.height >= 300;
  }
  function isBottomPanel(p, bd){
    var r = p.getBoundingClientRect(), b = bd.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    return Math.abs(r.bottom - b.bottom) < 6 && r.top > b.top + 20;
  }
  function findPanel(bd){
    var n = bd.nextElementSibling;
    if (n && isBottomPanel(n, bd)) return n;
    for (var i = bd.children.length - 1; i >= 0; i--) if (isBottomPanel(bd.children[i], bd)) return bd.children[i];
    return null;
  }

  document.addEventListener('click', function(e){
    var t = e.target;
    if (!t || t.nodeType !== 1) return;
    if (t.__sheetClosing) { e.stopPropagation(); e.preventDefault(); return; }   // ignore taps mid-slide
    if (t.__sheetPass) { t.__sheetPass = false; return; }                          // the replayed tap: let it through
    if (!looksLikeBackdrop(t)) return;
    // The comments sheet slides itself down (slowClose below). Letting this generic handler also run made the
    // sheet slide down, jump back up, then slide down again.
    if (t.id && t.id.indexOf('comment-sheet-backdrop-') === 0) return;
    var panel = findPanel(t);
    if (!panel) return;
    e.stopPropagation(); e.preventDefault();
    t.__sheetClosing = true;
    var savedPanel = panel.getAttribute('style'), savedBd = t.getAttribute('style');
    panel.style.animation = 'none';
    panel.style.transition = 'transform ' + CLOSE_MS + 'ms ' + EASE;
    t.style.transition = 'background-color ' + CLOSE_MS + 'ms ease';
    // force a style flush so the transition starts from the current position
    void panel.offsetHeight;
    panel.style.transform = 'translateY(100%)';
    t.style.backgroundColor = 'rgba(0,0,0,0)';
    setTimeout(function(){
      t.__sheetClosing = false;
      t.__sheetPass = true;
      t.click();                       // now run the panel's own close handler
      t.__sheetPass = false;
      setTimeout(function(){           // if the panel is still around (re-used / not closed), put it back
        if (panel.isConnected) { if (savedPanel == null) panel.removeAttribute('style'); else panel.setAttribute('style', savedPanel); }
        if (t.isConnected) { if (savedBd == null) t.removeAttribute('style'); else t.setAttribute('style', savedBd); }
      }, 60);
    }, CLOSE_MS);
  }, true);

  // The comments sheet is a draggable panel (no dim backdrop): slide it down slowly too when it is
  // closed by tapping the post behind it or the back arrow. Back-button/popstate closes stay immediate.
  document.addEventListener('DOMContentLoaded', function(){
    var orig = window.closeCommentSheet;
    if (typeof orig !== 'function' || orig.__slowClose) return;
    var timer = null;
    function slowClose(fromPopState){
      var panel = document.querySelector('[id^="comment-sheet-panel-"]');
      var self = this, args = arguments;
      if (fromPopState === true || !panel) { if (timer) { clearTimeout(timer); timer = null; } return orig.apply(self, args); }
      if (timer) return;               // already sliding down
      panel.style.transition = 'transform ' + CLOSE_MS + 'ms ' + EASE;
      void panel.offsetHeight;
      panel.style.transform = 'translateY(100%)';
      var dim = document.querySelector('[id^="comment-sheet-backdrop-"]');
      if (dim) { dim.style.animation = 'none'; dim.style.transition = 'background-color ' + CLOSE_MS + 'ms ease'; void dim.offsetHeight; dim.style.backgroundColor = 'rgba(0,0,0,0)'; }
      timer = setTimeout(function(){ timer = null; orig.apply(self, args); }, CLOSE_MS);
    }
    slowClose.__slowClose = true;
    window.closeCommentSheet = slowClose;
  });
})();


// Press feedback for the floating Back / Continue pills: the pill visibly shrinks and darkens the
// instant it's touched and holds that look for a moment, so even a quick tap clearly registers.
(function(){
  var down = new WeakMap();
  function pill(e){ return e.target && e.target.closest ? e.target.closest('.flow-pill') : null; }
  document.addEventListener('pointerdown', function(e){
    var el = pill(e); if (!el || el.disabled) return;
    down.set(el, Date.now()); el.classList.add('is-pressed');
  }, true);
  function release(e){
    var el = pill(e);
    document.querySelectorAll('.flow-pill.is-pressed').forEach(function(p){
      if (el && p !== el) { p.classList.remove('is-pressed'); return; }
      var wait = Math.max(0, 110 - (Date.now() - (down.get(p) || 0)));
      setTimeout(function(){ p.classList.remove('is-pressed'); }, wait);
    });
  }
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  document.addEventListener('touchstart', function(){}, { passive: true });
})();

// Accessibility: give every image an alt text. Only fills in a missing alt,
// never changes an existing one. Runs on added nodes only.
(function () {
  // Stops writing add-ons like Grammarly from drawing their marks inside the typing fields.
  function quiet(el) {
    try {
      if (el.hasAttribute('data-gramm')) return;
      el.setAttribute('data-gramm', 'false');
      el.setAttribute('data-gramm_editor', 'false');
      el.setAttribute('data-enable-grammarly', 'false');
    } catch (e) {}
  }
  function fix(img) {
    try {
      if (img.tagName === 'TEXTAREA' || img.tagName === 'INPUT') { quiet(img); return; }
      if (img.hasAttribute('alt')) return;
      var label = img.getAttribute('aria-label') || img.getAttribute('title') || '';
      if (!label) {
        var c = (img.className && img.className.baseVal === undefined ? String(img.className) : '').toLowerCase();
        if (/avatar|profile|pfp|photo-?thumb/.test(c)) label = 'Profile photo';
        else if (/logo/.test(c)) label = 'Stittch logo';
      }
      img.setAttribute('alt', label);
    } catch (e) {}
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG' || node.tagName === 'TEXTAREA' || node.tagName === 'INPUT') fix(node);
    else if (node.querySelectorAll) {
      var list = node.querySelectorAll('img,textarea,input');
      for (var i = 0; i < list.length; i++) fix(list[i]);
    }
  }
  try {
    var start = function () {
      scan(document.body);
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) scan(added[j]);
        }
      }).observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  } catch (e) {}
})();

// Upload progress bar: slow at first, fast at the end. Sits inside the upload area,
// display only. Glimpse uploads show nothing.
(function () {
  var MIN_BYTES = 120 * 1024, active = [], raf = 0, lastPick = null;
  document.addEventListener('change', function (e) {
    try {
      var t = e.target;
      if (t && t.tagName === 'INPUT' && t.type === 'file') lastPick = { id: t.id || '', el: t, t: Date.now() };
    } catch (err) {}
  }, true);
  function hostFor(c) {
    var el = c.id ? document.getElementById(c.id) : null;
    if (!el || !el.isConnected) el = c.el && c.el.isConnected ? c.el : null;
    if (!el) return null;
    var h = el.parentElement;
    while (h && h !== document.body && h.offsetHeight < 20) h = h.parentElement;
    return h && h !== document.body ? h : null;
  }
  function start(name, size) {
    try {
      if (!document.body || !(size >= MIN_BYTES)) return null;
      if (!lastPick || Date.now() - lastPick.t > 90000 || lastPick.id === 'glimpse-media-input') return null;
      // Course editor uploads show a spinner in their own Uploading button instead of this line
      if (/^course-/.test(lastPick.id || '')) return null;
      var bar = document.createElement('div');
      bar.setAttribute('data-upload-bar', '1');
      bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:4px;border-radius:99px;background:rgba(30,144,255,.18);overflow:hidden;pointer-events:none;z-index:5;transition:opacity .25s';
      bar.innerHTML = '<div data-bar style="height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#1e90ff,#4169e1)"></div>';
      var c = { id: lastPick.id, el: lastPick.el, wrap: bar, bar: bar.firstChild, host: null, t0: Date.now(),
                T: Math.min(40000, Math.max(2500, size / 200)), real: null, shown: 0, end: 0, state: 'run' };
      c.set = function (p) { if (typeof p === 'number') c.real = Math.max(0, Math.min(100, p)); };
      c.done = function () { if (c.state === 'run') { c.state = 'finish'; c.end = Date.now(); c.from = c.shown; } };
      c.fail = function () { if (c.state === 'run') { c.state = 'gone'; remove(c); } };
      active.push(c); loop();
      return c;
    } catch (e) { return null; }
  }
  function attach(c) {
    var h = hostFor(c);
    if (!h) return;
    if (c.host === h && c.wrap.parentNode === h) return;
    if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
    h.appendChild(c.wrap); c.host = h;
  }
  function remove(c) {
    try {
      c.state = 'gone';
      c.wrap.style.opacity = '0';
      setTimeout(function () { if (c.wrap.parentNode) c.wrap.parentNode.removeChild(c.wrap); }, 300);
    } catch (e) {}
  }
  function paint(c, v) {
    v = Math.max(c.shown, Math.min(100, v)); c.shown = v;
    attach(c); c.bar.style.width = v + '%';
  }
  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function tick() {
      raf = 0; var now = Date.now();
      active = active.filter(function (c) { return c.state !== 'gone'; });
      active.forEach(function (c) {
        if (c.state === 'run') {
          var v;
          if (c.real !== null) v = 92 * Math.pow(c.real / 100, 2);          // real progress, shown slow-then-fast
          else {
            var el = now - c.t0, f = el / c.T;
            v = f <= 1 ? 92 * Math.pow(f, 2.2) : 92 + 6 * (1 - Math.exp(-(el - c.T) / c.T));
          }
          paint(c, Math.min(v, 98));
        } else if (c.state === 'finish') {
          var k = Math.min(1, (now - c.end) / 350);                         // race to the end
          paint(c, c.from + (100 - c.from) * (k * k * (3 - 2 * k)));
          if (k >= 1) {
            c.state = 'done';
            setTimeout(function () { remove(c); }, 500);
          }
        }
      });
      if (active.some(function (c) { return c.state === 'run' || c.state === 'finish'; })) raf = requestAnimationFrame(tick);
    });
  }
  window.StitchUploadProgress = {
    start: start,
    wrap: function (promise, body, path) {
      var c = start((body && body.name) || (path ? String(path).split('/').pop() : 'File'), (body && body.size) || 0);
      if (!c) return promise;
      Promise.resolve(promise).then(function (r) { if (r && r.error) c.fail(); else c.done(); }, function () { c.fail(); });
      return promise;
    }
  };
})();

// Keep the keyboard open after sending a message or comment. It only closes when the
// person closes it (down arrow or back gesture).
(function keepKeyboardOnSend(){
  var SEND_RE = /send|addStreamComment|submitGlimpse|submitMessageRequestCompose|postComment|submitComment/i;
  var lastId = '';
  function isTextField(el){
    if (!el || el === document.body) return false;
    var t = (el.tagName || '').toUpperCase();
    if (t === 'TEXTAREA') return true;
    if (t === 'INPUT') { var ty = (el.type || 'text').toLowerCase(); return ['text','search','email','url','tel','number',''].indexOf(ty) !== -1; }
    return !!el.isContentEditable;
  }
  function sendButtonFrom(target){
    var btn = target && target.closest ? target.closest('button') : null;
    if (!btn) return null;
    var oc = btn.getAttribute('onclick') || '';
    if (!SEND_RE.test(oc) || /openChallengeSendPicker/.test(oc)) return null;
    return btn;
  }
  document.addEventListener('mousedown', function(e){
    try {
      var ae = document.activeElement;
      if (!isTextField(ae)) return;
      var btn = sendButtonFrom(e.target);
      if (!btn) return;
      e.preventDefault();               // keep focus (and the keyboard) on the text box
      lastId = ae.id || '';
    } catch (err) {}
  }, true);
  document.addEventListener('click', function(e){
    try {
      var btn = sendButtonFrom(e.target);
      if (!btn || !lastId) { lastId = ''; return; }
      var id = lastId; lastId = '';
      setTimeout(function(){
        var el = document.getElementById(id);
        if (el && isTextField(el) && !isTextField(document.activeElement)) {
          try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
        }
      }, 80);
    } catch (err) {}
  }, true);
})();

/* Desktop: bottom pull-up menus become anchored dropdowns, bottom form sheets become centred dialogs. */
(function(){
  var MQ = window.matchMedia ? window.matchMedia('(min-width:1100px) and (hover:hover) and (pointer:fine)') : { matches:false };
  var lastRect = null, lastAt = 0, lastTrigger = null;
  document.addEventListener('pointerdown', function(e){
    var t = e.target && e.target.closest ? e.target.closest('button,[onclick],a,[role="button"]') : null;
    if (t) { lastTrigger = t; lastRect = t.getBoundingClientRect(); lastAt = Date.now(); }
  }, true);
  // A screen can name the exact button a menu belongs to (see togglePersonProfileMenu): the menu then
  // always opens right under that button, whatever was clicked last.
  window.dskAnchorMenu = function(menuEl, triggerEl){
    if (!menuEl) return;
    menuEl.__dskAnchor = triggerEl || null;
    if (menuEl.__dsk === 'menu') place(menuEl);
  };

  var MENU_ID = /^(career-menu-dropdown|job-sheet-menu|admin-menu-sheet|post-menu-dropdown-.+|inbox-filter-dropdown|convo-options-menu|convo-attach-sheet)$/;
  function styleOf(el){ return (el.getAttribute('style') || '').replace(/\s+/g, ''); }
  function kindOf(el){
    if (el.id && MENU_ID.test(el.id)) return 'menu';
    var s = styleOf(el);
    if (s.indexOf('position:fixed') < 0 || s.indexOf('z-index:11001') < 0) return '';
    if (s.indexOf('border-radius:24px24px00') < 0) return '';
    return s.indexOf('padding:10px0') >= 0 ? 'menu' : 'dialog';
  }
  function place(el, first){
    if (el.id === 'inbox-filter-dropdown') return;   // placed under its own dots button by positionInboxFilterDropdown() in chat.js
    // Remember the button that opened this menu, so the menu can follow it (layout shifts, resize, scroll)
    if (first && !el.__dskAnchor && lastTrigger && lastTrigger.isConnected && Date.now() - lastAt < 4000 && !el.contains(lastTrigger)) el.__dskAnchor = lastTrigger;
    var w = el.offsetWidth || 272, h = el.offsetHeight || 200, vw = window.innerWidth, vh = window.innerHeight;
    // Use the live position of the button, not the one from the moment it was pressed
    var r = null;
    var a = el.__dskAnchor;
    if (a && a.isConnected) { var ar = a.getBoundingClientRect(); if (ar.width > 0 || ar.height > 0) r = ar; }
    if (!r) r = (lastRect && Date.now() - lastAt < 4000) ? lastRect : { left: vw - 60, right: vw - 24, top: 56, bottom: 72 };
    // The side panel sits on top of this area: keep the menu to the left of it so it is never covered.
    // Only when the button itself is left of the panel -- a button inside the panel's box must get its menu right under it.
    try {
      var rp = document.getElementById('desktop-right-panel');
      if (rp && rp.offsetWidth > 0 && window.getComputedStyle(rp).display !== 'none') {
        var rpl = rp.getBoundingClientRect().left;
        if (rpl > 200 && rpl < vw && r.right <= rpl + 1) vw = rpl;
      }
    } catch (e) {}
    var left = (r.right - w >= 12 || (r.left + r.right) / 2 > vw / 2) ? r.right - w : r.left;
    left = Math.max(12, Math.min(left, vw - w - 12));
    var top = r.bottom + 8;
    if (top + h > vh - 12) top = Math.max(12, r.top - h - 8);
    el.style.setProperty('left', left + 'px', 'important');
    el.style.setProperty('top', top + 'px', 'important');
    // Inside the chat overlay (it is shifted with a CSS transform) "fixed" is measured from the overlay, not the window,
    // which pushed the menu to the right, under the side panel. Measure where it really landed and correct for it.
    // A zero-size fixed probe next to the menu shows where "left:0; top:0" really is (immune to the opening animation).
    try {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;';
      (el.parentNode || document.body).appendChild(probe);
      var pr = probe.getBoundingClientRect();
      probe.remove();
      if (Math.abs(pr.left) > 1 || Math.abs(pr.top) > 1) {
        el.style.setProperty('left', (left - pr.left) + 'px', 'important');
        el.style.setProperty('top', (top - pr.top) + 'px', 'important');
      }
    } catch (e) {}
    if (first) {
      // Settle once the page has finished laying out
      var again = function(){ if (el.isConnected && !el.classList.contains('hidden')) place(el); };
      try { requestAnimationFrame(again); } catch (e) {}
      setTimeout(again, 200);
    }
  }
  function replaceOpenMenus(){
    if (!MQ.matches) return;
    var l = document.querySelectorAll('.dsk-menu');
    for (var i = 0; i < l.length; i++) { if (l[i].__dskAnchor && !l[i].classList.contains('hidden')) place(l[i]); }
  }
  window.addEventListener('resize', replaceOpenMenus);
  window.addEventListener('scroll', replaceOpenMenus, true);
  function scrimOf(el){
    var p = el.previousElementSibling;
    return p && /fixed/.test(styleOf(p) + ' ' + p.className) ? p : null;
  }
  function tag(el){
    if (!MQ.matches || el.__dsk) return;
    var k = kindOf(el); if (!k) return;
    el.__dsk = k;
    var sc = scrimOf(el);
    if (k === 'menu') { el.classList.add('dsk-menu'); if (sc) sc.classList.add('dsk-scrim-clear'); if (!el.classList.contains('hidden')) place(el, true); }
    else { el.classList.add('dsk-dialog'); if (sc) sc.classList.add('dsk-scrim-dim'); }
  }
  function scan(n){
    if (!n || n.nodeType !== 1) return;
    tag(n);
    if (n.querySelectorAll) { var l = n.querySelectorAll('[style*="z-index:11001"],#convo-options-menu'); for (var i = 0; i < l.length; i++) tag(l[i]); }
  }
  function start(){
    new MutationObserver(function(ms){
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'attributes') {
          var t = m.target;
          if (t.id === 'convo-options-menu' || t.id === 'convo-attach-sheet') { tag(t); if (t.classList.contains('hidden')) { t.__dskAnchor = null; } else if (MQ.matches) { t.__dskAnchor = null; place(t, true); } }
        } else for (var j = 0; j < m.addedNodes.length; j++) scan(m.addedNodes[j]);
      }
    }).observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class'] });
    scan(document.body);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

// ===== Emoji picker for the message boxes (chats, Stittch Bot, call chat, class messages) =====
// Smiley button at the left of the box. Opens a small panel above it, keyboard stays up.
const EMOJI_SET = [
  ['😀', 'Smileys', '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥳 🤩 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🤫 🫡 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 💀 ☠️ 🤡 👻 👽 🤖'],
  ['👍', 'Gestures', '👍 👎 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 🤝 🙏 👏 🙌 🫶 👐 🤲 💪 🦾 ✍️ 🤳 💅 🫵 👀 👁️ 🧠 🫀 👂 👃 👄 🦷 👅'],
  ['❤️', 'Hearts', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 💕 💞 💓 💗 💖 💘 💝 💟 ❣️ 💌 💋 💯 💢 💥 💫 💦 💨 🔥 ✨ ⭐ 🌟 ⚡ 🎉 🎊 🎈 🎁'],
  ['🐶', 'Animals and food', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦆 🦅 🦉 🦋 🐝 🐢 🐍 🐙 🐬 🐳 🌸 🌹 🌻 🌴 🍀 🍎 🍌 🍉 🍇 🍓 🍍 🥭 🍕 🍔 🍟 🌭 🍗 🍿 🍩 🍪 🎂 🍫 ☕ 🍵 🥤 🍺 🥂'],
  ['⚽', 'Activities', '⚽ 🏀 🏈 🎾 🏐 🏓 🥊 🎯 🎮 🕹️ 🎲 🎵 🎶 🎤 🎧 🎸 🥁 🎬 📚 🎓 🏆 🥇 🥈 🥉 🏅 ✈️ 🚗 🚌 🏍️ 🚀 🏠 🏫 ⛪ 🕌 🌍 🌅 🌙 ☀️ 🌈 ⛅ 🌧️'],
  ['💡', 'Objects', '📱 💻 ⌨️ 🖥️ 📷 🎥 📞 ☎️ 📺 ⏰ ⌛ 🔋 🔌 💡 🔦 📚 📖 📝 ✏️ 📌 📎 ✂️ 🔒 🔑 💰 💵 💳 🧾 📦 📅 📊 📈 📉 🧪 🔬 🩺 💊 🛒'],
  ['🚩', 'Flags', '🏁 🚩 🎌 🏴 🏳️ 🏳️‍🌈 🏳️‍⚧️ 🏴‍☠️ ' + 'AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CP CR CU CV CW CX CY CZ DE DG DJ DK DM DO DZ EA EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UN US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ').map(c => String.fromCodePoint(...c.split('').map(ch => 127397 + ch.charCodeAt(0)))).join(' ')],
  ['✅', 'Symbols', '✅ ❌ ❓ ❗ ‼️ ⚠️ 🚫 ✔️ ➕ ➖ ➗ ✖️ ♻️ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ ▶️ ⏸️ ⏩ 🔁 🔀 ➡️ ⬅️ ⬆️ ⬇️ 🔝 🆗 🆕 🆒 🔔 🔕 🇬🇭']
].map(c => ({ icon: c[0], name: c[1], list: c[2].split(' ') }));

function emojiIconSVG(size){
  size = size || 18;
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M8 14.2c.9 1.5 2.3 2.3 4 2.3s3.1-.8 4-2.3"/><circle cx="9" cy="9.7" r=".6" fill="currentColor"/><circle cx="15" cy="9.7" r=".6" fill="currentColor"/></svg>';
}
// Button HTML. targetId = id of the text box it feeds. cls/style let each screen style it like its neighbours.
function emojiButtonHTML(targetId, cls, style){
  return '<button type="button" id="emoji-btn-' + targetId + '" title="Emoji" aria-label="Emoji" '
    + 'onmousedown="event.preventDefault()" ontouchstart="event.preventDefault();toggleEmojiPicker(\'' + targetId + '\', this);" '
    + 'onclick="toggleEmojiPicker(\'' + targetId + '\', this)" '
    + 'class="' + (cls || '') + '" style="flex-shrink:0;display:flex;align-items:center;justify-content:center;' + (style || '') + '">' + emojiIconSVG(20) + '</button>';
}

let emojiPickerState = null;
let emojiDockedHeight = 0;   // >0 while the emoji panel is standing in for the keyboard (touch screens)
function emojiResync(){
  try { if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize')); } catch (e) {}
  try { window.dispatchEvent(new Event('resize')); } catch (e) {}
}
function emojiKeyboardSVG(size){
  size = size || 20;
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>';
}
let __emojiRecentMem = null;
function emojiRecents(){ try { const v = JSON.parse(localStorage.getItem('stitchEmojiRecent') || 'null'); if (Array.isArray(v)) return v; } catch (e) {} return __emojiRecentMem || []; }
function emojiRememberUse(ch){
  try {
    const r = emojiRecents().filter(x => x !== ch); r.unshift(ch);
    __emojiRecentMem = r.slice(0, 32);
    localStorage.setItem('stitchEmojiRecent', JSON.stringify(__emojiRecentMem));
  } catch (e) {}
}
function closeEmojiPicker(keepKeyboardClosed){
  const el = document.getElementById('emoji-picker');
  if (el) el.remove();
  const st = emojiPickerState;
  emojiPickerState = null;
  if (st) {
    if (st.stopPoll) st.stopPoll();
    if (st.ro) { try { st.ro.disconnect(); } catch (e) {} }
    document.removeEventListener('pointerdown', st.outside, true);
    if (st.outsideUp) document.removeEventListener('pointerup', st.outsideUp, true);
    window.removeEventListener('resize', st.reposition);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', st.reposition);
    if (window.visualViewport && st.searchGeo) window.visualViewport.removeEventListener('resize', st.searchGeo);
    if (st.btn) { st.btn.style.color = ''; if (st.docked) st.btn.innerHTML = emojiIconSVG(20); }
    if (st.docked) {
      emojiDockedHeight = 0;
      const inp = document.getElementById(st.targetId);
      if (inp) {
        if (st.hadInputMode == null) inp.removeAttribute('inputmode'); else inp.setAttribute('inputmode', st.hadInputMode);
        try { inp.blur(); if (!keepKeyboardClosed) inp.focus(); } catch (e) {}
      }
      emojiResync();
    }
  }
}

const EMOJI_KEYWORDS = {
  smile:'😀😃😄😁🙂😊😇😌', happy:'😀😃😄😁😊🥳🤩', grin:'😁😄😃', laugh:'😂🤣😆😹', funny:'😂🤣😜🤪', lol:'😂🤣', joy:'😂🤣😹',
  cry:'😢😭🥲😿', sad:'😞😔😟🙁😢😭', tears:'😢😭🥹', angry:'😠😡🤬', mad:'😠😡🤬', love:'😍🥰😘❤️💕💖💘', heart:'❤️🧡💛💚💙💜🖤🤍🤎💔💕💞💓💗💖', kiss:'😘😗😙😚💋',
  cool:'😎🆒', wink:'😉😜', tongue:'😛😝😜🤪', think:'🤔🧐', thinking:'🤔🧐', shock:'😱😲😮🤯', surprise:'😲😮😯🎉', scared:'😱😨😰', sleep:'😴💤😪', tired:'😫😩🥱😴',
  sick:'🤒🤢🤮🤧', party:'🥳🎉🎊🎈', celebrate:'🎉🎊🥳🍾', birthday:'🎂🎉🎈🎁🥳', gift:'🎁', fire:'🔥', hot:'🔥🥵', cold:'🥶❄️', star:'⭐🌟✨💫', sparkle:'✨💫', money:'💰💵💳🤑', cash:'💵💰',
  thumbs:'👍👎', yes:'👍✅✔️', no:'👎❌🚫', ok:'👌🆗👍', clap:'👏🙌', pray:'🙏', please:'🙏🥺', thanks:'🙏🤝', hand:'✋🤚🖐️👋', wave:'👋', strong:'💪🦾', muscle:'💪', peace:'✌️🕊️', victory:'✌️🏆',
  eyes:'👀', brain:'🧠', smart:'🧠🤓🎓', nerd:'🤓', study:'📚📖📝🎓✏️', book:'📚📖', school:'🏫🎓📚', graduate:'🎓', pen:'✏️📝', write:'📝✏️', computer:'💻🖥️⌨️', phone:'📱📞☎️', camera:'📷🎥', video:'🎥📺',
  music:'🎵🎶🎤🎧🎸🥁', song:'🎵🎶🎤', sing:'🎤🎶', game:'🎮🕹️🎲', football:'⚽', soccer:'⚽', basketball:'🏀', win:'🏆🥇🎉', trophy:'🏆', medal:'🏅🥇🥈🥉', run:'🏃', sport:'⚽🏀🏈🎾',
  dog:'🐶🐕', cat:'🐱🐈', animal:'🐶🐱🐭🐹🐰🦊🐻🐼🦁🐯🐮🐷🐸🐵', monkey:'🐵🙈🙉🙊', bird:'🐦🐧🦅🦉🐔', fish:'🐟🐠🐬🐳', flower:'🌸🌹🌻🌷', tree:'🌴🌳🌲', sun:'☀️🌞🌅', moon:'🌙🌛', rain:'🌧️☔', 
  food:'🍎🍔🍕🍟🍗🍜🍚🍞', eat:'🍴🍔🍕🍗', pizza:'🍕', burger:'🍔', rice:'🍚🍙', chicken:'🍗', fruit:'🍎🍌🍉🍇🍓🍊', drink:'🥤🍹🍺☕', coffee:'☕', tea:'🍵☕', water:'💧🚰', beer:'🍺🍻', cake:'🎂🍰',
  car:'🚗🚕🚙', bus:'🚌', plane:'✈️', travel:'✈️🌍🧳', home:'🏠🏡', world:'🌍🌎🌏', earth:'🌍🌎🌏', time:'⏰⌛🕘', clock:'⏰🕘', alarm:'⏰', check:'✅✔️', done:'✅✔️', wrong:'❌', warning:'⚠️', question:'❓', idea:'💡', light:'💡🔦',
  lock:'🔒', key:'🔑', work:'💼💻', office:'💼🏢', chart:'📊📈📉', graph:'📈📉📊', up:'⬆️📈', down:'⬇️📉', hundred:'💯', perfect:'💯👌', zero:'0️⃣', one:'1️⃣', ghost:'👻', skull:'💀☠️', devil:'😈👿', angel:'😇👼',
  baby:'👶', man:'👨', woman:'👩', family:'👪', couple:'👫💑', hug:'🤗🫂', shy:'😊🙈', bored:'😑😐', ok_hand:'👌', rocket:'🚀', bomb:'💣', crown:'👑', diamond:'💎', ring:'💍', rose:'🌹', rainbow:'🏳️‍🌈🌈', pride:'🏳️‍🌈', flag:'🚩🏁🏴🏳️'
};
let __emojiIndex = null;
function emojiSearchIndex(){
  if (__emojiIndex) return __emojiIndex;
  const names = {}; let dn = null;
  try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {}
  const flags = (EMOJI_SET.find(t => t.name === 'Flags') || { list: [] }).list;
  flags.forEach(f => {
    const cps = Array.from(f).map(ch => ch.codePointAt(0));
    if (cps.length === 2 && cps[0] >= 127462 && cps[0] <= 127487) {
      const code = String.fromCharCode(cps[0] - 127397, cps[1] - 127397);
      let nm = ''; try { nm = dn ? dn.of(code) : ''; } catch (e) {}
      names[f] = (nm + ' ' + code + ' flag').toLowerCase();
    }
  });
  __emojiIndex = { names };
  return __emojiIndex;
}
function emojiSearch(q){
  q = (q || '').trim().toLowerCase();
  if (!q) return [];
  const out = [], seen = new Set();
  const add = ch => { if (!seen.has(ch)) { seen.add(ch); out.push(ch); } };
  const all = []; EMOJI_SET.forEach(t => t.list.forEach(ch => all.push(ch)));
  if (all.indexOf(q) !== -1) add(q);                              // they typed the emoji itself
  Object.keys(EMOJI_KEYWORDS).forEach(k => { if (k.indexOf(q) === 0 || (q.length > 2 && k.indexOf(q) !== -1)) (typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(EMOJI_KEYWORDS[k]), s => s.segment) : Array.from(EMOJI_KEYWORDS[k])).forEach(add); });
  EMOJI_SET.forEach(t => { if (t.name.toLowerCase().indexOf(q) !== -1 && t.name !== 'Flags') t.list.forEach(add); });
  const idx = emojiSearchIndex().names;
  Object.keys(idx).forEach(f => { if ((' ' + idx[f]).indexOf(' ' + q) !== -1) add(f); });
  return out.slice(0, 160);
}
function emojiDeleteBack(input){
  let s = input.selectionStart != null ? input.selectionStart : input.value.length;
  const e2 = input.selectionEnd != null ? input.selectionEnd : s;
  if (e2 > s) { input.value = input.value.slice(0, s) + input.value.slice(e2); }
  else if (s > 0) {
    const before = input.value.slice(0, s);
    let cut = 1;
    try {
      if (Intl.Segmenter) { const segs = Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(before)); cut = segs.length ? segs[segs.length - 1].segment.length : 1; }
      else { const cp = Array.from(before); cut = cp.length ? cp[cp.length - 1].length : 1; }
    } catch (e) {}
    input.value = before.slice(0, s - cut) + input.value.slice(s); s = s - cut;
  } else return;
  try { input.setSelectionRange(s, s); } catch (e) {}
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function emojiSearchSVG(size){ return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'; }
function emojiBackSVG(size){ return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'; }
function emojiBackspaceSVG(size){ return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h10a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7 6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>'; }
function toggleEmojiPicker(targetId, btn){
  if (emojiPickerState && emojiPickerState.targetId === targetId) { closeEmojiPicker(); return; }
  closeEmojiPicker();
  const input = document.getElementById(targetId);
  if (!input) return;
  const anchor = btn.parentElement || btn;
  const cs = getComputedStyle(anchor);
  const sheet = cs.getPropertyValue('--cu-sheet').trim();
  const dark = document.body.classList.contains('dark-mode');
  const bg = sheet || (dark ? '#1e1e1e' : '#ffffff');
  const fg = cs.getPropertyValue('--cu-fg').trim() || (dark ? '#f2f2f2' : '#1f2937');
  const soft = dark || sheet ? 'rgba(255,255,255,0.08)' : 'rgba(10,37,64,0.06)';
  const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  // Desktop chat: the type box lifts and the panel opens right under it, like a phone keyboard
  const ovEl = document.getElementById('overlay');
  const desk = !touch && window.innerWidth >= 1100 && !!ovEl && ovEl.contains(input) && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation';
  const docked = touch || desk;
  const kbH = Math.max(240, Math.min(420, (typeof __kbLastReal === 'number' && __kbLastReal > 120) ? __kbLastReal : Math.round(window.innerHeight * 0.4)));
  const el = document.createElement('div');
  el.id = 'emoji-picker';
  el.style.cssText = docked
    ? 'position:fixed;z-index:20000;' + (desk ? 'left:0;width:100%;' : 'left:0;right:0;') + 'bottom:0;height:' + kbH + 'px;background:' + bg + ';color:' + fg + ';border-top:1px solid rgba(10,37,64,.08);display:flex;flex-direction:column;overflow:hidden;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:content-box;'
    : 'position:fixed;z-index:20000;width:min(calc(100vw - 24px),372px);height:300px;border-radius:20px;background:' + bg + ';color:' + fg + ';box-shadow:0 14px 44px rgba(10,37,64,.22),0 0 0 1px rgba(10,37,64,.07);display:flex;flex-direction:column;overflow:hidden;animation:dskPop .16s ease-out both;';
  const tabs = [{ icon: '🕘', name: 'Recent', list: emojiRecents() }].concat(EMOJI_SET);
  // Desktop: as many columns as fit, and tall enough to show a whole group without scrolling
  let deskCols = 8;
  let deskLast = '';
  function deskLayout(){
    if (!desk) return;
    const r = ovEl.getBoundingClientRect();
    const cols = Math.max(8, Math.min(24, Math.floor((r.width - 24) / 44)));
    const big = Math.max.apply(null, EMOJI_SET.filter(x => x.name !== 'Flags').map(x => x.list.length));
    const rows = Math.ceil(big / cols);
    const h = Math.max(250, Math.min(Math.round(window.innerHeight * 0.34), 112 + rows * 40 - 80));   // shorter tray: the chat above stays visible and the grid scrolls
    const sig = Math.round(r.left) + '|' + Math.round(r.width) + '|' + h;
    if (sig === deskLast) return;          // nothing moved: do not poke the layout again (avoids a resize loop)
    deskLast = sig; deskCols = cols;
    el.style.left = Math.round(r.left) + 'px'; el.style.width = Math.round(r.width) + 'px';
    el.style.height = h + 'px';
    emojiDockedHeight = h;
    const g = el.querySelector('#emoji-grid'); if (g) g.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    emojiResync();
  }
  let cur = emojiRecents().length ? 0 : 1;
  const strip = touch;   // phones show matches in one scrolling strip above the search field
  let searching = false, query = '';
  const iconBtn = 'width:38px;height:36px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0;opacity:.75;';
  const cellsHTML = list => list.map(ch => '<button type="button" data-e="' + ch + '" style="height:38px;font-size:24px;line-height:1;border-radius:10px;">' + ch + '</button>').join('');
  const GRID = 'flex:1;min-height:0;overflow-y:auto;padding:2px 8px 10px;display:grid;grid-template-columns:repeat(8,1fr);gap:2px;align-content:start;-webkit-overflow-scrolling:touch;';
  const STRIP = 'height:48px;flex-shrink:0;overflow-x:auto;overflow-y:hidden;display:flex;align-items:center;gap:2px;padding:6px 8px 0;-webkit-overflow-scrolling:touch;scrollbar-width:none;';
  function paint(){
    const t = tabs[cur];
    if (searching) {
      const row =
        '<div style="display:flex;align-items:center;gap:6px;padding:' + (strip ? '4px 8px 8px' : '14px 8px 8px') + ';flex-shrink:0;">' +
          '<button type="button" data-act="exitsearch" aria-label="Back" style="' + iconBtn + '">' + emojiBackSVG(22) + '</button>' +
          '<input id="emoji-search-input" type="text" value="' + query.replace(/"/g, '&quot;') + '" placeholder="Search emoji" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" style="flex:1;min-width:0;height:36px;border-radius:12px;border:0;outline:0;padding:0 12px;font-size:15px;background:' + soft + ';color:inherit;">' +
          '<button type="button" data-act="del" aria-label="Delete" style="' + iconBtn + '">' + emojiBackspaceSVG(22) + '</button>' +
        '</div>';
      // Phones: one scrolling strip of matches right above the search field, like a keyboard bar.
      el.innerHTML = strip
        ? '<div id="emoji-results" style="' + STRIP + '"></div>' + row
        : row + '<div id="emoji-results" style="' + GRID + (desk ? 'grid-template-columns:repeat(' + deskCols + ',1fr);' : '') + '"></div>';
      renderResults();
      return;
    }
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:2px;padding:14px 6px 8px;flex-shrink:0;">' +
        '<button type="button" data-act="search" aria-label="Search emoji" style="' + iconBtn + '">' + emojiSearchSVG(21) + '</button>' +
        '<div style="flex:1;min-width:0;display:flex;gap:1px;">' +
          tabs.map((x, i) => '<button type="button" data-tab="' + i + '" title="' + x.name + '" style="flex:1;min-width:0;height:36px;border-radius:10px;font-size:18px;line-height:1;background:' + (i === cur ? soft : 'transparent') + ';">' + x.icon + '</button>').join('') +
        '</div>' +
        '<button type="button" data-act="del" aria-label="Delete" style="' + iconBtn + '">' + emojiBackspaceSVG(22) + '</button>' +
      '</div>' +
      '<div style="padding:4px 12px 4px;font-size:12px;font-weight:700;opacity:.55;flex-shrink:0;font-family:\'Gendy\',\'Montserrat\',sans-serif;">' + t.name + '</div>' +
      '<div id="emoji-grid" style="' + GRID + (desk ? 'grid-template-columns:repeat(' + deskCols + ',1fr);' : '') + '">' +
        (t.list.length ? cellsHTML(t.list) : '<div style="grid-column:1/-1;padding:24px 8px;text-align:center;font-size:13px;opacity:.55;">Emojis you use will show up here</div>') +
      '</div>';
  }
  function renderResults(){
    const box = el.querySelector('#emoji-results'); if (!box) return;
    const res = emojiSearch(query);
    if (strip) {
      box.innerHTML = res.length ? res.map(ch => '<button type="button" data-e="' + ch + '" style="width:42px;height:40px;flex-shrink:0;font-size:26px;line-height:1;border-radius:10px;">' + ch + '</button>').join('')
        : '<div style="padding:0 12px;font-size:13px;opacity:.55;white-space:nowrap;">' + (query.trim() ? 'No emoji found' : 'Type a word like “love”, “food” or “Ghana”') + '</div>';
      box.scrollLeft = 0; return;
    }
    box.innerHTML = res.length ? cellsHTML(res)
      : '<div style="grid-column:1/-1;padding:28px 8px;text-align:center;font-size:13px;opacity:.55;">' + (query.trim() ? 'No emoji found' : 'Type a word like “love”, “food” or “Ghana”') + '</div>';
  }
  // While searching on a phone the real keyboard is up: sit the panel on top of it and lift the chat by both
  let geoBusy = false, kbSeen = false, geoPoll = null;
  function realKb(){
    const vv = window.visualViewport;
    let k = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
    const vk = navigator.virtualKeyboard;
    if (vk && vk.boundingRect) k = Math.max(k, Math.round(vk.boundingRect.height || 0));
    return k > 50 ? k : 0;
  }
  function searchGeometry(){
    if (!touch || geoBusy) return;
    geoBusy = true;
    const si = el.querySelector('#emoji-search-input');
    const focused = !!si && document.activeElement === si;
    let kb = 0;
    if (searching) {
      kb = realKb();
      if (kb) { kbSeen = true; if (typeof __kbLastReal === 'number') __kbLastReal = Math.max(__kbLastReal, kb); }
      else if (focused) {
        if (kbSeen) { try { si.blur(); } catch (e) {} }
        else kb = Math.min(420, Math.max(240, (typeof __kbLastReal === 'number' && __kbLastReal > 120) ? __kbLastReal : Math.round(window.innerHeight * 0.4)));
      }
    }
    const h = searching ? 104 : kbH;
    el.style.bottom = kb + 'px'; el.style.height = h + 'px';
    el.style.paddingBottom = searching && kb > 0 ? '0px' : 'env(safe-area-inset-bottom,0px)';
    emojiDockedHeight = h + kb;
    emojiResync();
    geoBusy = false;
  }
  function setSearching(on){
    searching = on; if (!on) query = ''; kbSeen = false;
    clearInterval(geoPoll); geoPoll = on ? setInterval(searchGeometry, 200) : null;
    paint(); searchGeometry();
    if (on) { const si = el.querySelector('#emoji-search-input'); if (si) { try { si.focus(); } catch (e) {} } }
    else { try { input.focus(); } catch (e) {} }
  }
  let delTimer = null, delRepeat = null;
  function stopDel(){ clearTimeout(delTimer); clearInterval(delRepeat); delTimer = delRepeat = null; }
  function place(){
    if (desk) { deskLayout(); return; }
    if (docked) return;
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth || 372;
    let left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    let top = r.top - el.offsetHeight - 8;
    if (top < 8) top = Math.min(r.bottom + 8, window.innerHeight - el.offsetHeight - 8);
    el.style.left = left + 'px'; el.style.top = Math.max(8, top) + 'px';
  }
  function insert(ch){
    const s = input.selectionStart != null ? input.selectionStart : input.value.length;
    const e2 = input.selectionEnd != null ? input.selectionEnd : s;
    if (input.maxLength > 0 && input.value.length - (e2 - s) + ch.length > input.maxLength) return;
    input.value = input.value.slice(0, s) + ch + input.value.slice(e2);
    const pos = s + ch.length;
    try { input.setSelectionRange(pos, pos); } catch (e) {}
    input.dispatchEvent(new Event('input', { bubbles: true }));
    emojiRememberUse(ch);
    tabs[0].list = emojiRecents();
    if (cur === 0 && !searching) paint();
  }
  // keep the keyboard up: never let the panel steal focus
  el.addEventListener('mousedown', e => { if (e.target.id !== 'emoji-search-input') e.preventDefault(); });
  el.addEventListener('click', e => {
    const ee = e.target.closest('[data-e]');
    if (ee) { insert(ee.getAttribute('data-e')); if (window.haptic) window.haptic(4); return; }
    const aa = e.target.closest('[data-act]');
    if (aa) {
      const act = aa.getAttribute('data-act');
      if (act === 'search') setSearching(true);
      else if (act === 'exitsearch') setSearching(false);
      return;
    }
    const tt = e.target.closest('[data-tab]');
    if (tt) { cur = parseInt(tt.getAttribute('data-tab'), 10); tabs[0].list = emojiRecents(); paint(); }
  });
  el.addEventListener('input', e => { if (e.target.id === 'emoji-search-input') { query = e.target.value; renderResults(); } });
  // Delete button: one tap removes one emoji/character; hold to keep deleting
  el.addEventListener('pointerdown', e => {
    const d = e.target.closest('[data-act="del"]'); if (!d) return;
    emojiDeleteBack(input); if (window.haptic) window.haptic(4);
    stopDel(); delTimer = setTimeout(() => { delRepeat = setInterval(() => emojiDeleteBack(input), 55); }, 380);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, stopDel));
  paint();
  document.body.appendChild(el);
  place();
  const outsideCore = target => { if (el.contains(target) || btn.contains(target)) return; if (docked && anchor.contains(target) && target !== input) return; closeEmojiPicker(docked && target !== input); };
  // Like the phone keyboard: swiping through the messages leaves the panel open; only a real tap outside closes it
  let downPt = null;
  const outside = e => {
    if (!docked || e.pointerType === 'mouse') { outsideCore(e.target); return; }
    if (el.contains(e.target)) { downPt = null; return; }
    downPt = { x: e.clientX, y: e.clientY, target: e.target };
  };
  const outsideUp = e => {
    if (!downPt) return;
    const d = downPt; downPt = null;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    outsideCore(d.target);
  };
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('pointerup', outsideUp, true);
  document.addEventListener('pointercancel', () => { downPt = null; }, true);
  window.addEventListener('resize', place);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', place);
  if (docked && window.visualViewport) window.visualViewport.addEventListener('resize', searchGeometry);
  emojiPickerState = { targetId, btn, outside, outsideUp, reposition: place, searchGeo: searchGeometry, stopPoll: function(){ clearInterval(geoPoll); geoPoll = null; }, docked, hadInputMode: input.getAttribute('inputmode') };
  btn.style.color = '#1e90ff';
  if (desk) { deskLayout(); try { if (window.ResizeObserver) { const ro = new ResizeObserver(() => deskLayout()); ro.observe(ovEl); emojiPickerState.ro = ro; } } catch (e) {} }
  if (docked) {
    // Stands in for the keyboard: hides the system one, keeps the cursor, lifts the screen.
    emojiDockedHeight = desk ? emojiDockedHeight : kbH + 0;
    btn.innerHTML = emojiKeyboardSVG(20);
    input.setAttribute('inputmode', 'none');
    try { input.blur(); input.focus(); } catch (e) {}
    emojiResync();
    setTimeout(emojiResync, 120);
  } else {
    try { input.focus(); } catch (e) {}
  }
}


// ===== Fluid sheets: drag a bottom sheet down, release with momentum, spring back or close =====
window.haptic = function(ms){ try { if (navigator.vibrate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate(ms || 8); } catch (e) {} };
(function(){
  if (!('ontouchstart' in window)) return;                       // touch devices only
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DECEL = 0.99;                                              // momentum projection rate
  function project(v){ return (v / 1000) * DECEL / (1 - DECEL); }
  function rubber(over, dim){ var c = 0.55; return (over * dim * c) / (dim + c * Math.abs(over)); }

  // Critically damped spring (damping 1.0). Starts from the live value and the finger's velocity.
  function spring(from, to, v0, response, step, done){
    var k = Math.pow(2 * Math.PI / response, 2), c = 2 * Math.sqrt(k);
    var x = from, v = v0, last = performance.now(), raf;
    function tick(now){
      var dt = Math.min(0.032, (now - last) / 1000); last = now;
      var a = -k * (x - to) - c * v; v += a * dt; x += v * dt;
      step(x);
      if (Math.abs(x - to) < 0.5 && Math.abs(v) < 8) { step(to); if (done) done(); return; }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return function cancel(){ cancelAnimationFrame(raf); };
  }

  function isDimBackdrop(el){
    if (!el || el.nodeType !== 1 || !el.hasAttribute('onclick')) return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(cs.backgroundColor || '');
    if (!m) return false;
    var a = m[4] === undefined ? 1 : parseFloat(m[4]);
    if (a < 0.05 || +m[1] > 60 || +m[2] > 60 || +m[3] > 60) return false;
    var r = el.getBoundingClientRect();
    return r.width >= 280 && r.height >= 300;
  }
  function bottomPanel(p, bd){
    var r = p.getBoundingClientRect(), b = bd.getBoundingClientRect();
    return r.width && r.height && Math.abs(r.bottom - b.bottom) < 6 && r.top > b.top + 20;
  }
  // From a touched element, find { panel, backdrop } if it sits inside a dimmed bottom sheet.
  function sheetFor(t){
    for (var p = t, i = 0; p && p.nodeType === 1 && i < 12; p = p.parentElement, i++) {
      var bd = p.parentElement;
      if (bd && isDimBackdrop(bd) && bottomPanel(p, bd)) return { panel: p, bd: bd };
      var prev = p.previousElementSibling;
      if (prev && isDimBackdrop(prev) && bottomPanel(p, prev)) return { panel: p, bd: prev };
    }
    return null;
  }
  function scrollableAbove(t, panel){
    for (var n = t; n && n !== panel.parentElement; n = n.parentElement) {
      if (n.nodeType === 1 && n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
    }
    return null;
  }

  function fadeBd(s, y){            // the dim lifts as the sheet leaves, so the page behind comes back with your finger
    if (!s || !s.bdRGB) return;
    var base = s.bdRGB[4] === undefined ? 1 : parseFloat(s.bdRGB[4]);
    var k = Math.max(0, Math.min(1, 1 - Math.max(0, y) / (s.h || 300)));
    s.bd.style.transition = 'none'; s.bd.style.backgroundColor = 'rgba(' + s.bdRGB[1] + ',' + s.bdRGB[2] + ',' + s.bdRGB[3] + ',' + (base * k) + ')';
  }
  // Put the panel back where it rests without replaying the slide-up (the "rebuilds from below" glitch).
  // Entrance animation stays off while shown and comes back once it's hidden.
  function settlePanel(s){
    var p = s.panel;
    if (s.savedStyle == null) p.removeAttribute('style'); else p.setAttribute('style', s.savedStyle);
    p.style.animation = 'none';
    var mo = new MutationObserver(function(){
      if (!p.isConnected || p.classList.contains('hidden') || p.getClientRects().length === 0) { p.style.removeProperty('animation'); mo.disconnect(); }
    });
    mo.observe(p, { attributes: true, attributeFilter: ['class', 'style'] });
    if (p.parentElement) mo.observe(p.parentElement, { attributes: true, attributeFilter: ['class', 'style'] });
  }
  var st = null, running = null;
  document.addEventListener('touchstart', function(e){
    if (e.touches.length !== 1 || window.matchMedia('(min-width:1100px) and (hover:hover) and (pointer:fine)').matches) { st = null; return; }
    var t = e.target; if (!t || t.nodeType !== 1) return;
    if (t.closest && t.closest('input,textarea,select,[contenteditable="true"],.dsk-menu')) { st = null; return; }
    var s = sheetFor(t); if (!s) { st = null; return; }
    if (s.bd.__sheetClosing) { st = null; return; }
    if (running) { running(); running = null; }                    // interruptible: grab it mid-flight
    var r = s.panel.getBoundingClientRect(), cur = new DOMMatrix(getComputedStyle(s.panel).transform).m42 || 0;
    var sc = scrollableAbove(t, s.panel);
    st = { panel: s.panel, bd: s.bd, y0: e.touches[0].clientY, x0: e.touches[0].clientX, base: cur,
           inHandle: (e.touches[0].clientY - r.top) < 72, scroller: sc, drag: false, dead: false, hist: [], h: r.height,
           savedStyle: s.panel.getAttribute('style'), savedBd: s.bd.getAttribute('style'), bdRGB: (/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(getComputedStyle(s.bd).backgroundColor) || [0,0,0,0,1]) };
  }, { passive: true, capture: true });

  document.addEventListener('touchmove', function(e){
    if (!st || st.dead) return;
    var tch = e.touches[0], dy = tch.clientY - st.y0, dx = tch.clientX - st.x0;
    if (!st.drag) {
      if (Math.abs(dy) < 10 && Math.abs(dx) < 10) return;           // hysteresis before committing to a direction
      var canDrag = Math.abs(dy) > Math.abs(dx) && dy > 0 && (st.inHandle || !st.scroller || st.scroller.scrollTop <= 0);
      if (!canDrag) { st.dead = true; return; }
      st.drag = true; st.y0 = tch.clientY; dy = 0;                 // track from here so it stays glued to the finger
      st.panel.style.animation = 'none'; st.panel.style.transition = 'none'; st.panel.style.willChange = 'transform';
    }
    e.preventDefault();
    var y = st.base + dy;
    y = y >= 0 ? y : rubber(y, st.h);                              // resist when pulled upward past rest
    st.panel.style.transform = 'translateY(' + y + 'px)';
    fadeBd(st, y);
    st.hist.push({ t: performance.now(), y: y }); if (st.hist.length > 6) st.hist.shift();
  }, { passive: false, capture: true });

  function end(){
    if (!st) return; var s = st; st = null;
    if (!s.drag) return;
    var y = new DOMMatrix(getComputedStyle(s.panel).transform).m42 || 0;
    var h0 = s.hist[0], h1 = s.hist[s.hist.length - 1], v = 0;
    if (h0 && h1 && h1.t > h0.t) v = (h1.y - h0.y) / ((h1.t - h0.t) / 1000);
    var dismiss = v > 0 ? (y + project(v) > s.h * 0.4 || v > 500) : (y > s.h * 0.4 && v > -300);   // velocity sign decides, not just position
    if (dismiss) {
      window.haptic(6);
      s.bd.__sheetClosing = false;
      running = spring(y, s.h, v, reduce ? 0.12 : 0.3, function(x){ s.panel.style.transform = 'translateY(' + x + 'px)'; fadeBd(s, x); }, function(){
        running = null; s.bd.__sheetPass = true; s.bd.click(); s.bd.__sheetPass = false;
        setTimeout(function(){
          // the comments sheet animates itself away: putting it back here made it flash up again
          if (s.panel.id && s.panel.id.indexOf('comment-sheet-panel-') === 0) return;
          if (s.panel.isConnected) settlePanel(s);
          if (s.bd.isConnected) { if (s.savedBd == null) s.bd.removeAttribute('style'); else s.bd.setAttribute('style', s.savedBd); }
        }, 80);
      });
    } else {
      running = spring(y, 0, v, reduce ? 0.12 : 0.35, function(x){ s.panel.style.transform = 'translateY(' + x + 'px)'; fadeBd(s, x); }, function(){
        running = null;
        if (s.savedBd == null) s.bd.removeAttribute('style'); else s.bd.setAttribute('style', s.savedBd);
        settlePanel(s);
      });
    }
  }
  document.addEventListener('touchend', end, { passive: true, capture: true });
  document.addEventListener('touchcancel', end, { passive: true, capture: true });
})();


// ===== Empty states: a faded ghost of the real content with the message under it =====
function ghostEmptyHTML(msg, ghostHtml){
  if (!ghostHtml) return '<div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">' + msg + '</div>';
  return '<div class="ghost-empty"><div class="ghost" aria-hidden="true">' + ghostHtml + '</div><div class="ghost-msg">' + msg + '</div></div>';
}
// Renders `fn` with `obj[key]` temporarily swapped for sample rows, so the real renderer draws the ghost
function ghostWith(obj, key, sample, fn){
  var old = obj[key], html = '';
  try { obj[key] = sample; html = fn() || ''; } catch (e) { html = ''; }
  obj[key] = old;
  return html;
}


// ---- "Back to top" arrow: appears while scrolling back UP a long page, jumps to the top ----
(function(){
  let btn = null, hideT = null, last = new WeakMap(), cur = null;
  const SKIP = '#emoji-picker, [id^="comment-sheet-panel-"], [id*="convo"], [id*="chat"], [id*="message"], [id*="glimpse"], textarea';
  function ensure(){
    if (btn) return btn;
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'to-top-btn'; btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    btn.style.cssText = 'position:fixed;right:16px;bottom:calc(88px + env(safe-area-inset-bottom,0px));width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;z-index:9500;background:rgba(255,255,255,.94);color:#1e90ff;box-shadow:0 6px 20px rgba(10,37,64,.18),0 0 0 1px rgba(10,37,64,.06);opacity:0;transform:translateY(8px) scale(.92);pointer-events:none;transition:opacity .2s,transform .2s;-webkit-tap-highlight-color:transparent;';
    btn.addEventListener('click', function(){
      try { if (window.haptic) window.haptic('light'); } catch (e) {}
      if (cur && cur.isConnected) { try { cur.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { cur.scrollTop = 0; } }
      hide();
    });
    document.body.appendChild(btn);
    return btn;
  }
  function place(b){
    // Desktop: sit in the middle of the free space between the left menu and the side panel
    if (window.innerWidth < 1100) { b.style.left = ''; b.style.right = '16px'; return; }
    let l = 0, r = window.innerWidth;
    try {
      const nav = document.getElementById('desktop-nav'), rp = document.getElementById('desktop-right-panel');
      if (nav) { const x = nav.getBoundingClientRect(); if (x.width > 0 && x.right < window.innerWidth) l = x.right; }
      if (rp) { const x = rp.getBoundingClientRect(); if (x.width > 0 && x.left > l) r = x.left; }
    } catch (e) {}
    b.style.right = 'auto'; b.style.left = Math.round(l + (r - l) / 2 - 22) + 'px';
  }
  function show(){ const b = ensure(); place(b); b.style.opacity = '1'; b.style.transform = 'none'; b.style.pointerEvents = 'auto'; clearTimeout(hideT); hideT = setTimeout(hide, 3500); }
  function hide(){ if (!btn) return; btn.style.opacity = '0'; btn.style.transform = 'translateY(8px) scale(.92)'; btn.style.pointerEvents = 'none'; }
  // Back-to-top arrow disabled: it should never appear
  return;
  document.addEventListener('scroll', function(e){
    const el = e.target;
    if (!el || el === document || el.nodeType !== 1 || el.matches(SKIP) || el.closest(SKIP)) return;
    if (el.scrollHeight < el.clientHeight * 2.2) return;
    const prev = last.get(el) || 0, now = el.scrollTop; last.set(el, now);
    if (now < 250) { hide(); return; }
    if (now < prev - 4) { cur = el; show(); }          // moving back up, well below the top
    else if (now > prev + 4) hide();                   // heading down again
  }, true);
})();


// ---- Cover picker: same colours + line motifs as the Space cards, plus a few more patterns ----
// Course cover illustrations (courses only; Spaces keep the line motifs)
const COURSE_COVER_ART = [
          // 0 biology: leaf + flask
          `<path d="M62 12c20 4 30 24 22 46-18 2-34-8-38-26 4-10 10-16 16-20z" fill="#fff" opacity=".85"/><path d="M52 62C58 44 64 32 74 22" stroke="#34d399" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="16" y="44" width="14" height="10" rx="3" fill="#fff" opacity=".9"/><path d="M18 54h10l8 26a6 6 0 0 1-6 8H16a6 6 0 0 1-6-8z" fill="#fff" opacity=".6"/><path d="M14 72h18l4 10a4 4 0 0 1-4 6H14a4 4 0 0 1-4-6z" fill="#34d399" opacity=".85"/><circle cx="21" cy="78" r="2.5" fill="#fff"/>`,
          // 1 maths: calculator
          `<rect x="22" y="10" width="56" height="80" rx="9" fill="#fff" opacity=".88"/><rect x="30" y="18" width="40" height="16" rx="4" fill="#60a5fa"/><g fill="#94a3b8"><circle cx="38" cy="48" r="5"/><circle cx="50" cy="48" r="5"/><circle cx="62" cy="48" r="5"/><circle cx="38" cy="62" r="5"/><circle cx="50" cy="62" r="5"/><circle cx="62" cy="62" r="5"/><circle cx="38" cy="76" r="5"/><circle cx="50" cy="76" r="5"/></g><circle cx="62" cy="76" r="5" fill="#fb923c"/>`,
          // 2 geography: globe
          `<circle cx="50" cy="48" r="32" fill="#fff" opacity=".85"/><path d="M34 30c8-4 14 2 12 10s-10 6-12 14-8 4-10-4 2-16 10-20zM58 52c8-4 14 2 12 10s-8 8-14 4 0-12 2-14z" fill="#34d399" opacity=".9"/><ellipse cx="50" cy="48" rx="32" ry="10" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><rect x="40" y="82" width="20" height="5" rx="2.5" fill="#fff" opacity=".9"/><path d="M50 80v4" stroke="#fff" stroke-width="3"/>`,
          // 3 books
          `<rect x="14" y="62" width="72" height="14" rx="3" fill="#fff" opacity=".9"/><rect x="20" y="46" width="60" height="14" rx="3" fill="#fda4af"/><rect x="26" y="30" width="48" height="14" rx="3" fill="#fde68a"/><rect x="32" y="14" width="36" height="14" rx="3" fill="#a5b4fc"/><rect x="20" y="66" width="14" height="3" rx="1.5" fill="#94a3b8"/>`,
          // 4 science: atom
          `<ellipse cx="50" cy="50" rx="38" ry="14" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/><ellipse cx="50" cy="50" rx="38" ry="14" transform="rotate(60 50 50)" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/><ellipse cx="50" cy="50" rx="38" ry="14" transform="rotate(120 50 50)" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/><circle cx="50" cy="50" r="8" fill="#fde68a"/><circle cx="86" cy="50" r="4" fill="#fff"/><circle cx="32" cy="19" r="4" fill="#fff"/>`,
          // 5 idea: lightbulb
          `<path d="M50 10c-16 0-28 12-28 28 0 10 6 16 11 22 3 3 4 6 4 10h26c0-4 1-7 4-10 5-6 11-12 11-22 0-16-12-28-28-28z" fill="#fde68a"/><rect x="38" y="72" width="24" height="7" rx="3" fill="#fff" opacity=".9"/><rect x="42" y="82" width="16" height="6" rx="3" fill="#fff" opacity=".9"/><path d="M42 36c2-6 8-9 14-8" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".9"/>`,
          // 6 computing: laptop
          `<rect x="20" y="20" width="60" height="42" rx="6" fill="#fff" opacity=".9"/><rect x="26" y="26" width="48" height="30" rx="3" fill="#60a5fa"/><path d="M34 36l-5 5 5 5M66 36l5 5-5 5M54 33l-8 16" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M10 68h80l-6 10a6 6 0 0 1-5 3H21a6 6 0 0 1-5-3z" fill="#fff" opacity=".75"/>`,
          // 7 art: palette
          `<path d="M50 12C28 12 10 28 10 48s16 38 36 38c8 0 10-6 6-11-4-5 0-11 7-11h13c8 0 18-4 18-14C90 26 72 12 50 12z" fill="#fff" opacity=".9"/><circle cx="30" cy="42" r="6" fill="#fb7185"/><circle cx="46" cy="30" r="6" fill="#fbbf24"/><circle cx="66" cy="32" r="6" fill="#34d399"/><circle cx="76" cy="50" r="6" fill="#60a5fa"/><circle cx="34" cy="62" r="5" fill="#a78bfa"/>`,
          // 8 rocket
          `<path d="M50 8c14 10 20 26 18 46H32C30 34 36 18 50 8z" fill="#fff" opacity=".92"/><circle cx="50" cy="34" r="8" fill="#60a5fa"/><path d="M32 46L16 62l4 12 12-8zM68 46l16 16-4 12-12-8z" fill="#fb7185"/><path d="M42 58h16l-4 14h-8z" fill="#fde68a"/><path d="M46 74h8l-4 14z" fill="#fb923c"/>`,
          // 9 graduation cap
          `<path d="M50 20L10 40l40 20 40-20z" fill="#fff" opacity=".92"/><path d="M26 50v16c0 6 11 12 24 12s24-6 24-12V50L50 62z" fill="#fff" opacity=".7"/><path d="M86 42v22" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/><circle cx="86" cy="68" r="4" fill="#fde68a"/>`,
          // 10 music
          `<path d="M38 22l44-10v52" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round" opacity=".9"/><path d="M38 22v50" stroke="#fff" stroke-width="5" opacity=".9"/><ellipse cx="29" cy="74" rx="12" ry="9" fill="#fff" opacity=".92"/><ellipse cx="73" cy="64" rx="12" ry="9" fill="#fda4af"/>`,
          // 11 chart / data
          `<rect x="14" y="14" width="72" height="72" rx="10" fill="#fff" opacity=".88"/><rect x="24" y="52" width="12" height="26" rx="3" fill="#60a5fa"/><rect x="44" y="36" width="12" height="42" rx="3" fill="#34d399"/><rect x="64" y="24" width="12" height="54" rx="3" fill="#fb923c"/><path d="M24 40l20-12 16 8 14-14" stroke="#a78bfa" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
];
const COURSE_COVER_ART_KEYS = COURSE_COVER_ART.map((_, i) => 'i' + i);
const COVER_PATTERNS = ['m0','m1','m2','m3','m4','m5','zigzag','diagonal','rings','stripes','grid','cross'];
const __coverPatternCache = {};
function coverPalette(){ return (typeof classCardPalette !== 'undefined' && classCardPalette.length) ? classCardPalette : [['#2563eb','#1d4ed8'],['#059669','#047857'],['#d97706','#b45309'],['#dc2626','#b91c1c'],['#7c3aed','#6d28d9'],['#0891b2','#0e7490'],['#db2777','#be185d'],['#65a30d','#4d7c0f']]; }
// key = "<colourIndex>:<pattern>", w = pixel width (16:9)
function coverPatternDataUrl(key, w){
  w = w || 960;
  const ck = key + '@' + w;
  if (__coverPatternCache[ck]) return __coverPatternCache[ck];
  const parts = String(key).split(':'), ci = (parseInt(parts[0], 10) || 0), pk = parts[1] || 'm0';
  const pal = coverPalette(), col = pal[ci % pal.length];
  const iArt = /^i(\d+)$/.exec(pk);
  if (iArt) {
    const art = COURSE_COVER_ART[parseInt(iArt[1], 10) % COURSE_COVER_ART.length] || '';
    const sw = 960, sh = 540;
    const svgStr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + sw + ' ' + sh + '" width="' + sw + '" height="' + sh + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + col[0] + '"/><stop offset="1" stop-color="' + col[1] + '"/></linearGradient></defs>' +
      '<rect width="' + sw + '" height="' + sh + '" fill="url(#g)"/><circle cx="760" cy="300" r="230" fill="#fff" opacity=".1"/>' +
      '<svg x="540" y="70" width="400" height="400" viewBox="0 0 100 100">' + art + '</svg></svg>';
    const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
    __coverPatternCache[ck] = u;
    return u;
  }
  const W = w, H = Math.round(w * 9 / 16), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, col[0]); grad.addColorStop(1, col[1]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const k = W / 960;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const mi = /^m(\d)$/.exec(pk);
  if (mi && typeof classCardMotifs !== 'undefined') {
    // exactly the motif the Space cards use (SVG 300x100 stretched over the card)
    const svg = classCardMotifs[parseInt(mi[1], 10) % classCardMotifs.length] || '';
    g.save(); g.scale(W / 300, H / 100);
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.fillStyle = 'rgba(255,255,255,0.16)';
    const sw = /stroke-width="(\d+)"/.exec(svg); g.lineWidth = sw ? +sw[1] : 42;
    const pm = /<path d="([^"]+)"/.exec(svg); if (pm) { try { g.stroke(new Path2D(pm[1])); } catch (e) {} }
    const cm = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(svg);
    if (cm) { g.beginPath(); g.arc(+cm[1], +cm[2], +cm[3], 0, Math.PI * 2); g.fill(); }
    g.restore();
  } else {
    g.strokeStyle = 'rgba(255,255,255,0.17)';
    const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    if (pk === 'zigzag') {
      g.lineWidth = 20 * k; const amp = 34 * k, per = 68 * k;
      for (let y = 0; y < H + amp * 2; y += 92 * k) { g.beginPath(); for (let x = 0, i = 0; x <= W + per; x += per / 2, i++) { const yy = y + (i % 2 ? amp : 0); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
    } else if (pk === 'diagonal') {
      g.lineWidth = 34 * k; for (let x = -H; x < W + H; x += 92 * k) line(x, H, x + H, 0);
    } else if (pk === 'rings') {
      g.lineWidth = 34 * k; for (let r = 40 * k; r < W * 1.2; r += 84 * k) { g.beginPath(); g.arc(W * 0.5, H * 0.5, r, 0, Math.PI * 2); g.stroke(); }
    } else if (pk === 'stripes') {
      g.lineWidth = 26 * k; for (let y = 20 * k; y < H + 40 * k; y += 62 * k) line(0, y, W, y);
    } else if (pk === 'grid') {
      g.strokeStyle = 'rgba(255,255,255,0.24)'; g.lineWidth = 4 * k;
      for (let x = 0; x < W; x += 56 * k) line(x, 0, x, H); for (let y = 0; y < H; y += 56 * k) line(0, y, W, y);
    } else if (pk === 'cross') {
      g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 7 * k; const s = 12 * k;
      for (let y = 40 * k, r = 0; y < H + 40 * k; y += 84 * k, r++) for (let x = (r % 2 ? 84 : 42) * k; x < W + 40 * k; x += 84 * k) { line(x - s, y, x + s, y); line(x, y - s, x, y + s); }
    }
  }
  let url = '';
  try { url = cv.toDataURL('image/jpeg', 0.86); } catch (e) { url = ''; }
  __coverPatternCache[ck] = url;
  return url;
}
// which "<colour>:<pattern>" a stored cover came from (so the picker can highlight it)
function coverKeyOfUrl(url){
  if (!url) return '';
  for (const ck in __coverPatternCache) { if (__coverPatternCache[ck] === url && /@960$/.test(ck)) return ck.replace(/@960$/, ''); }
  return '';
}
// o: { cover, label, pickFn, uploadJs, clearJs, error }
function coverPickerHTML(o){
  const pal = coverPalette();
  const selKey = coverKeyOfUrl(o.cover), sp = selKey.split(':');
  const selC = selKey ? (parseInt(sp[0], 10) || 0) : -1, selP = selKey ? sp[1] : '';
  const useC = selC >= 0 ? selC : 0, useP = selP || (o.art ? 'i0' : 'm0');
  const has = !!o.cover;
  const swatches = pal.map((c, i) =>
    '<button type="button" onclick="' + o.pickFn + '(\'' + i + ':' + useP + '\')" aria-label="Colour ' + (i + 1) + '" style="width:32px;height:32px;border-radius:50%;flex-shrink:0;background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ');' +
    (selC === i ? 'box-shadow:0 0 0 2px #fff,0 0 0 4px ' + c[0] + ';' : 'box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);') + '"></button>').join('');
  const tiles = (o.art ? COURSE_COVER_ART_KEYS : COVER_PATTERNS).map(pk => {
    const src = coverPatternDataUrl(useC + ':' + pk, 200);
    return '<button type="button" onclick="' + o.pickFn + '(\'' + useC + ':' + pk + '\')" aria-label="Pattern ' + pk + '" style="width:64px;height:38px;border-radius:10px;flex-shrink:0;overflow:hidden;background:url(' + src + ') center/cover;' +
      (selP === pk ? 'box-shadow:0 0 0 2px #fff,0 0 0 4px ' + pal[useC % pal.length][0] + ';' : 'box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);') + '"></button>';
  }).join('');
  return '<div class="mb-4">' +
    '<label class="text-xs font-bold uppercase tracking-wide mb-1 block" style="color:' + (o.error ? '#dc2626' : '#9ca3af') + ';">' + (o.label || 'Cover') + ' (required)</label>' +
    '<div class="relative rounded-2xl overflow-hidden mb-3" style="height:128px;' + (has ? '' : 'border:1.5px dashed ' + (o.error ? '#dc2626' : '#d1d5db') + ';background:rgba(10,37,64,.03);') + '">' +
      (has ? '<img src="' + o.cover + '" class="w-full h-full object-cover" alt="">' +
             '<button type="button" onclick="' + o.clearJs + '" aria-label="Remove" class="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-white" style="background:rgba(0,0,0,0.5);font-size:16px;line-height:1;">×</button>'
           : '<div class="w-full h-full flex items-center justify-center text-center px-6" style="font-size:13px;font-weight:600;color:' + (o.error ? '#dc2626' : '#9ca3af') + ';">Pick a colour and ' + (o.art ? 'illustration' : 'pattern') + ', or upload a picture, to continue</div>') +
    '</div>' +
    '<button type="button" onclick="' + o.uploadJs + '" class="flex items-center justify-center gap-2 w-full" style="height:42px;border-radius:21px;font-size:14px;font-weight:700;color:#0a2540;background:rgba(10,37,64,.06);margin-bottom:12px;">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>Upload a picture</button>' +
    '<div style="display:flex;flex-wrap:nowrap;gap:8px;padding:3px 4px;margin-bottom:10px;overflow-x:auto;" class="no-scrollbar">' + swatches + '</div>' +
    '<button type="button" onclick="var p=this.nextElementSibling;var o=p.style.display===\'none\';p.style.display=o?\'flex\':\'none\';this.setAttribute(\'aria-expanded\',o);this.lastElementChild.style.transform=o?\'rotate(270deg)\':\'rotate(90deg)\';" aria-expanded="false" class="w-full flex items-center justify-between text-left text-sm text-gray-700" style="border:1px solid rgba(128,128,128,0.25);border-radius:16px;padding:13px 16px;"><span style="font-weight:600;">' + (o.art ? 'Illustration' : 'Pattern') + '</span><span style="display:inline-block;color:#9ca3af;transform:rotate(90deg);line-height:1;">&rsaquo;</span></button>' +
    '<div style="display:none;flex-wrap:wrap;gap:10px;padding:10px 4px 3px;">' + tiles + '</div>' +
  '</div>';
}


// ---- "Install Stittch" prompt: shown after login so people can add the web app to their home screen ----
(function(){
  const KEY = 'stitchInstallPrompt';           // { n: times dismissed, t: last dismissed (ms), done: 1 }
  let deferred = null, shown = false, card = null;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const standalone = () => { try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; } };
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = isIOS || /Android/i.test(ua) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function(){ write(Object.assign(read(), { done: 1 })); closeCard(); });

  function closeCard(){
    if (!card) return;
    const c = card; card = null;
    c.style.transform = 'translateY(110%)'; c.style.opacity = '0';
    setTimeout(function(){ if (c.parentNode) c.parentNode.removeChild(c); }, 320);
  }
  function dismiss(){ const s = read(); write({ n: (s.n || 0) + 1, t: Date.now(), done: s.done }); closeCard(); }

  window.showInstallPrompt = function(force){
    if (shown && !force) return;
    if (standalone()) return;
    const s = read();
    if (!force && (s.done || (s.n || 0) >= 3 || (s.t && Date.now() - s.t < 7 * 864e5))) return;
    if (!force && !isMobile) return;                       // desktop browsers have their own install button
    // Android/Chrome gives us a real install dialog; iPhone Safari has none, so show the steps
    if (!deferred && !isIOS && !force) return;
    shown = true;
    const dark = document.body.classList.contains('dark-mode');
    card = document.createElement('div');
    card.id = 'install-card';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Install Stittch');
    card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:30000;max-width:460px;margin:0 auto;border-radius:24px;padding:18px 18px 16px;' +
      'background:' + (dark ? '#1f2024' : '#ffffff') + ';color:' + (dark ? '#f2f2f2' : '#0a2540') + ';box-shadow:0 18px 50px rgba(10,37,64,.28),0 0 0 1px ' + (dark ? 'rgba(255,255,255,.08)' : 'rgba(10,37,64,.06)') + ';' +
      'transform:translateY(110%);opacity:0;transition:transform .38s cubic-bezier(.2,.9,.25,1),opacity .25s;font-family:inherit;';
    const steps = isIOS && !deferred
      ? '<div style="font-size:13.5px;line-height:1.5;opacity:.75;margin-top:2px;">Tap <b>Share</b> <span style="display:inline-block;vertical-align:-3px;"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg></span> in Safari, then <b>Add to Home Screen</b>. You can find this again anytime in <b>Settings</b>.</div>'
      : '<div style="font-size:13.5px;line-height:1.5;opacity:.75;margin-top:2px;">Add it to your home screen for faster access and a full-screen experience. No app store needed. You can also do this anytime in <b>Settings</b>.</div>';
    const btn = 'height:46px;border-radius:23px;font-size:15px;font-weight:700;font-family:\'Gendy\',\'Montserrat\',sans-serif;background:' + (dark ? 'rgba(255,255,255,.1)' : '#eceef1') + ';color:' + (dark ? '#f2f2f2' : '#0a2540') + ';';
    const actions = isIOS && !deferred
      ? '<button type="button" id="install-no" style="width:100%;' + btn + '">Got it</button>'
      : '<div style="display:flex;gap:10px;"><button type="button" id="install-no" style="flex:1;' + btn + '">Not now</button>' +
        '<button type="button" id="install-yes" style="flex:1;' + btn + '">Install app</button></div>';
    card.innerHTML =
      '<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">' +
        '<img src="/assets/icon-192.png?v=2" alt="" width="52" height="52" style="width:52px;height:52px;border-radius:13px;box-shadow:0 0 0 1px rgba(10,37,64,.08);flex-shrink:0;">' +
        '<div style="min-width:0;"><div style="font-size:18px;font-weight:700;font-family:\'Gendy\',\'Montserrat\',sans-serif;">Install Stittch</div>' + steps + '</div>' +
      '</div>' + actions;
    document.body.appendChild(card);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (card) { card.style.transform = 'none'; card.style.opacity = '1'; } }); });
    const no = card.querySelector('#install-no'); if (no) no.onclick = dismiss;
    const yes = card.querySelector('#install-yes');
    if (yes) yes.onclick = async function(){
      const d = deferred; deferred = null;
      if (!d) { closeCard(); return; }
      // take our own card away first, so the browser's install box is never shown on top of it
      if (card) { const c0 = card; card = null; if (c0.parentNode) c0.parentNode.removeChild(c0); }
      try { d.prompt(); const r = await d.userChoice; if (r && r.outcome === 'accepted') write(Object.assign(read(), { done: 1 })); else write({ n: (read().n || 0) + 1, t: Date.now(), done: read().done }); } catch (e) {}
      closeCard();
    };
  };

  // Settings > "Download the app"
  window.stitchAppInstalled = standalone;
  window.installAppFromSettings = function(){
    if (standalone()) { openAppAlertModal('Stittch is already installed on this device. Open it from your home screen.'); return; }
    // Android / Chrome: open the browser's own install box straight away (one tap here, one tap on its Install), no extra card first
    if (deferred) {
      const d = deferred; deferred = null;
      try { d.prompt(); d.userChoice.then(function(r){ if (r && r.outcome === 'accepted') write(Object.assign(read(), { done: 1 })); }).catch(function(){}); } catch (e) {}
      return;
    }
    if (isIOS) { shown = false; window.showInstallPrompt(true); return; }
    openAppAlertModal(/Android/i.test(ua)
      ? 'Open your browser menu (the three dots) and tap "Install app" or "Add to Home screen".'
      : 'In Chrome or Edge, use the install icon at the right end of the address bar, or open the menu and choose "Install Stittch". On a phone, open the browser menu and tap "Add to Home screen".');
  };

  // After sign-in: no in-app card. The first tap in the app opens Chrome's own install box (Chrome only allows it from a tap).
  // iPhone Safari has no such box, so it keeps the small "Share, then Add to Home Screen" card.
  window.__installArmed = false; window.__installBusy = false; window.__installAt = 0;
  function installEligible(){
    if (standalone() || !isMobile) return false;
    const s = read();
    return !(s.done || (s.n || 0) >= 3 || (s.t && Date.now() - s.t < 7 * 864e5));
  }
  function onInstallTap(){
    if (!deferred) return;                                   // Chrome has not offered the box yet; try on a later tap
    document.removeEventListener('click', onInstallTap, true);
    window.__installArmed = false; window.__installBusy = true; window.__installAt = Date.now();
    const d = deferred; deferred = null;
    try {
      d.prompt();
      d.userChoice.then(function(r){
        if (r && r.outcome === 'accepted') write(Object.assign(read(), { done: 1 }));
        else write({ n: (read().n || 0) + 1, t: Date.now(), done: read().done });
      }).catch(function(){}).then(function(){ window.__installBusy = false; window.__installAt = Date.now(); });
    } catch (e) { window.__installBusy = false; }
  }
  let tries = 0;
  const iv = setInterval(function(){
    if (++tries > 400 || shown) { clearInterval(iv); return; }
    const gate = document.getElementById('auth-gate');
    const inApp = gate && gate.classList.contains('auth-hidden') && document.getElementById('screen') && document.getElementById('screen').children.length;
    if (!inApp) return;
    clearInterval(iv);
    if (isIOS) { setTimeout(function(){ try { window.showInstallPrompt(); } catch (e) {} }, 4500); return; }
    if (!installEligible()) return;
    window.__installArmed = true;
    document.addEventListener('click', onInstallTap, true);
  }, 1500);
})();


// ---- Push notifications: ask on a tap (soft prompt + Settings row) ----
(function(){
  const KEY = 'stitchPushPrompt';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const standalone = () => { try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; } };
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // 'unsupported' | 'denied' | 'granted' | 'default'
  window.pushStatus = function(){
    try {
      if (typeof isNativeApp === 'function' && isNativeApp()) return 'granted';
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
      return Notification.permission;
    } catch (e) { return 'unsupported'; }
  };
  window.enablePushNotifications = async function(){
    if (window.pushStatus() === 'unsupported') return 'unsupported';
    try {
      if (Notification.permission === 'default') await Notification.requestPermission();
      if (Notification.permission === 'granted') {
        _pushInitDone = false;               // let the normal setup subscribe this device now
        await initPushNotifications();
      }
    } catch (e) { console.warn('Enabling push failed:', e); }
    return window.pushStatus();
  };
  window.pushSettingsSub = function(){
    const s = window.pushStatus();
    return s === 'granted' ? 'On for this device' : s === 'denied' ? 'Blocked in your browser settings' : s === 'default' ? 'Tap to turn on' : (isIOS && !standalone() ? 'Add Stittch to your home screen first' : 'Not supported on this browser');
  };
  window.pushSettingsTap = async function(){
    const s = window.pushStatus();
    if (s === 'unsupported') {
      openAppAlertModal(isIOS && !standalone() ? 'On iPhone, notifications work once Stittch is added to your home screen. Tap Share, then Add to Home Screen, and open Stittch from there.' : 'This browser does not support notifications.');
    } else if (s === 'denied') {
      openAppAlertModal('Notifications are blocked for Stittch. Allow them in your browser or phone settings (site settings for Stittch), then come back here.');
    } else if (s === 'default') {
      const r = await window.enablePushNotifications();
      if (r === 'granted') openAppAlertModal('Notifications are on. You will get messages, calls and updates on this device.');
      if (document.getElementById('profile-menu-push-sub')) document.getElementById('profile-menu-push-sub').textContent = window.pushSettingsSub();
    } else {
      openAppAlertModal('Notifications are already on for this device. Choose which ones you get with the switches below.');
    }
  };

  let card = null, shown = false;
  function closeCard(){ if (!card) return; const c = card; card = null; c.style.transform = 'translateY(110%)'; c.style.opacity = '0'; setTimeout(function(){ if (c.parentNode) c.parentNode.removeChild(c); }, 320); }
  function showPushPrompt(){
    if (shown || window.pushStatus() !== 'default') return;
    const s = read();
    if ((s.n || 0) >= 3 || (s.t && Date.now() - s.t < 7 * 864e5)) return;
    shown = true;
    const dark = document.body.classList.contains('dark-mode');
    card = document.createElement('div'); card.id = 'push-card';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Turn on notifications');
    card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:30000;max-width:460px;margin:0 auto;border-radius:24px;padding:18px 18px 16px;background:' + (dark ? '#1f2024' : '#ffffff') + ';color:' + (dark ? '#f2f2f2' : '#0a2540') + ';box-shadow:0 18px 50px rgba(10,37,64,.28),0 0 0 1px ' + (dark ? 'rgba(255,255,255,.08)' : 'rgba(10,37,64,.06)') + ';transform:translateY(110%);opacity:0;transition:transform .38s cubic-bezier(.2,.9,.25,1),opacity .25s;';
    const btn = 'flex:1;height:46px;border-radius:23px;font-size:15px;font-weight:700;font-family:\'Gendy\',\'Montserrat\',sans-serif;background:' + (dark ? 'rgba(255,255,255,.1)' : '#eceef1') + ';color:' + (dark ? '#f2f2f2' : '#0a2540') + ';';
    card.innerHTML =
      '<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">' +
        '<img src="/assets/icon-192.png?v=2" alt="" width="52" height="52" style="width:52px;height:52px;border-radius:13px;box-shadow:0 0 0 1px rgba(10,37,64,.08);flex-shrink:0;">' +
        '<div style="min-width:0;"><div style="font-size:18px;font-weight:700;font-family:\'Gendy\',\'Montserrat\',sans-serif;">Turn on notifications</div>' +
        '<div style="font-size:13.5px;line-height:1.5;opacity:.75;margin-top:2px;">Get messages, calls and class updates even when Stittch is closed. You can change this anytime in <b>Settings</b>.</div></div>' +
      '</div><div style="display:flex;gap:10px;"><button type="button" id="push-no" style="' + btn + '">Not now</button><button type="button" id="push-yes" style="' + btn + '">Turn on</button></div>';
    document.body.appendChild(card);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (card) { card.style.transform = 'none'; card.style.opacity = '1'; } }); });
    card.querySelector('#push-no').onclick = function(){ const p = read(); write({ n: (p.n || 0) + 1, t: Date.now() }); closeCard(); };
    card.querySelector('#push-yes').onclick = async function(){ closeCard(); await window.enablePushNotifications(); };
  }
  window.showPushPrompt = showPushPrompt;

  // After sign-in: no in-app card. A tap in the app opens Chrome's own "Allow notifications" box,
  // but only after the install box has had its turn, so the two never open on the same tap.
  function pushEligible(){
    if (window.pushStatus() !== 'default') return false;
    const p = read();
    return !((p.n || 0) >= 3 || (p.t && Date.now() - p.t < 7 * 864e5));
  }
  async function onPushTap(){
    if (window.__installArmed || window.__installBusy) return;          // install box goes first
    if (Date.now() - (window.__installAt || 0) < 1200) return;          // never on the same tap that closed it
    if (!pushEligible()) { document.removeEventListener('click', onPushTap, true); return; }
    document.removeEventListener('click', onPushTap, true);
    const r = await window.enablePushNotifications();
    if (r === 'default') { const p = read(); write({ n: (p.n || 0) + 1, t: Date.now() }); }   // box dismissed without a choice
  }
  let tries = 0;
  const iv = setInterval(function(){
    if (++tries > 600 || shown) { clearInterval(iv); return; }
    const gate = document.getElementById('auth-gate');
    const inApp = gate && gate.classList.contains('auth-hidden') && document.getElementById('screen') && document.getElementById('screen').children.length;
    if (!inApp) return;
    clearInterval(iv);
    if (!pushEligible()) return;
    document.addEventListener('click', onPushTap, true);
  }, 1500);
})();

/* Video safety net: any <video>/<audio> that fails to load (a flaky mobile connection right after
   login, a stale cache entry) quietly retries a few times instead of staying stuck on a blank frame.
   Players that already handle their own errors (onerror attribute) are left alone. */
(function(){
  if (window.__vidSafetyNet) return; window.__vidSafetyNet = true;
  var MAX = 3, failed = new Set();
  function bust(url, n){
    if (!url || url.indexOf('blob:') === 0 || url.indexOf('data:') === 0) return url;
    var hash = '', i = url.indexOf('#'); if (i >= 0) { hash = url.slice(i); url = url.slice(0, i); }
    url = url.replace(/([?&])_vr=\d+&?/, '$1').replace(/[?&]$/, '');
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + '_vr=' + n + hash;
  }
  function retry(el){
    var n = (+el.dataset.vidRetry || 0) + 1;
    if (n > MAX) { failed.add(el); return; }
    el.dataset.vidRetry = String(n);
    if (!el.dataset.vidBase) el.dataset.vidBase = el.getAttribute('src') || '';
    setTimeout(function(){
      if (!el.isConnected) return;
      var wasPlaying = el.autoplay;
      el.setAttribute('src', bust(el.dataset.vidBase, n));
      try { el.load(); if (wasPlaying) { var p = el.play(); if (p && p.catch) p.catch(function(){}); } } catch (e) {}
    }, 600 * n);
  }
  document.addEventListener('error', function(e){
    var el = e.target;
    if (!el || (el.tagName !== 'VIDEO' && el.tagName !== 'AUDIO')) return;
    if (el.hasAttribute('onerror') || el.srcObject) return;
    if (!el.getAttribute('src')) return;
    retry(el);
  }, true);
  document.addEventListener('loadeddata', function(e){ if (e.target && e.target.dataset) { delete e.target.dataset.vidRetry; failed.delete(e.target); } }, true);
  window.addEventListener('online', function(){
    failed.forEach(function(el){ if (el.isConnected) { el.dataset.vidRetry = '0'; retry(el); } });
    failed.clear();
  });
})();

/* ---- Desktop rail: the selected pill flows from one option to the next (leading edge reaches the new icon first, trailing edge follows) ---- */
(function(){
  var GROUPS = ['dnav-main-list', 'dnav-classroom-list', 'dnav-bottom'];
  var lastGrp = null;
  function ensureFlow(grp){
    var f = grp.querySelector(':scope > .dnav-flow');
    if (!f) { f = document.createElement('span'); f.className = 'dnav-flow'; f.setAttribute('aria-hidden', 'true'); grp.insertBefore(f, grp.firstChild); }
    return f;
  }
  function syncGroup(grp){
    var f = ensureFlow(grp);
    if (!grp.offsetParent) { grp._ft = null; f.classList.remove('on'); return; }
    var act = grp.querySelector('.dnav-item.dnav-active:not(.dnav-profile):not(.dn-th)');
    if (!act) {
      if (f.classList.contains('on') && grp._ft) {
        // hand the pill over: shrink toward the group that now has it
        var other = null; GROUPS.forEach(function(id){ var g = document.getElementById(id); if (g && g !== grp && g.offsetParent && g.querySelector('.dnav-item.dnav-active:not(.dnav-profile):not(.dn-th)')) other = g; });
        if (other) {
          var below = other.getBoundingClientRect().top > grp.getBoundingClientRect().top, Hh = grp.clientHeight;
          f.style.transition = 'top .24s cubic-bezier(.25,.9,.3,1), bottom .24s cubic-bezier(.25,.9,.3,1), opacity .2s ease .08s';
          if (below) { f.style.top = Hh + 'px'; f.style.bottom = '0px'; } else { f.style.top = '0px'; f.style.bottom = Hh + 'px'; }
          f.classList.remove('on'); grp._ft = null; return;
        }
      }
      f.classList.remove('on'); grp._ft = null; return;
    }
    var top = act.offsetTop, h = act.offsetHeight, bottom = grp.clientHeight - top - h;
    if (grp._ft && grp._ft.top === top && grp._ft.h === h) return;
    var first = !grp._ft || !f.classList.contains('on');
    var enterFrom = 0;
    if (first && lastGrp && lastGrp !== grp && lastGrp.offsetParent) { enterFrom = (grp.getBoundingClientRect().top > lastGrp.getBoundingClientRect().top) ? -1 : 1; }
    var down = !first && top > grp._ft.top;
    var EASE = 'cubic-bezier(.25,.9,.3,1)';
    var ld = '.2s ' + EASE, tr = '.32s ' + EASE + ' .07s';
    if (enterFrom) {
      // arrives from the group that held the pill: starts as a sliver at the near edge, then grows into place
      f.style.transition = 'none'; f.classList.add('on');
      var H = grp.clientHeight;
      if (enterFrom < 0) { f.style.top = '0px'; f.style.bottom = (H - 0) + 'px'; } else { f.style.top = H + 'px'; f.style.bottom = '0px'; }
      void f.offsetWidth;
      f.style.transition = 'top .3s ' + EASE + ' .08s, bottom .3s ' + EASE + ' .08s, opacity .15s ease';
    }
    else if (first) { f.style.transition = 'none'; }
    else { f.style.transition = 'top ' + (down ? tr : ld) + ', bottom ' + (down ? ld : tr) + ', opacity .15s ease'; }
    f.style.top = top + 'px'; f.style.bottom = bottom + 'px';
    f.classList.add('on');
    grp._ft = { top: top, h: h };
    lastGrp = grp;
    if (first && !enterFrom) { void f.offsetWidth; f.style.transition = ''; }
  }
  var raf = 0;
  function sync(){
    if (window.innerWidth < 1100) return;
    var nav = document.getElementById('desktop-nav'); if (!nav) return;
    GROUPS.forEach(function(id){ var g = document.getElementById(id); if (g) syncGroup(g); });
    nav.classList.add('dnav-flow-ready');
  }
  function queue(){ if (raf) return; raf = requestAnimationFrame(function(){ raf = 0; sync(); }); }
  var attached = false;
  setInterval(function(){
    var nav = document.getElementById('desktop-nav');
    if (nav && !attached) {
      attached = true;
      new MutationObserver(queue).observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
      var sh = document.getElementById('app-shell');
      if (sh) new MutationObserver(queue).observe(sh, { attributes: true, attributeFilter: ['class'] });
      queue();
    }
    if (nav && !nav.classList.contains('dnav-flow-ready')) queue();
  }, 500);
  window.addEventListener('resize', function(){ GROUPS.forEach(function(id){ var g = document.getElementById(id); if (g) g._ft = null; }); queue(); });
})();

/* Media notification guard: Chrome keeps a "now playing" card for any video that has played, even
   after you leave the post. When nothing is playing, drop the lock-screen card and release video
   elements that were played but are no longer on screen. They reload on the next play(). */
(function(){
  try {
    var origPlay = HTMLMediaElement.prototype.play;
    // Put back a source that the sweep below released. Native <video controls> buttons do not go through
    // play() from script, so this is also called when the video scrolls back into view, is tapped, or the tab returns.
    function restoreSrc(v){
      try {
        if (v && v.__stitchSrc && !v.getAttribute('src') && !v.srcObject) {
          var t = v.__stitchTime || 0, src = v.__stitchSrc;
          v.__stitchSrc = null;
          v.setAttribute('src', src);
          if (t > 0) v.addEventListener('loadedmetadata', function(){ try { v.currentTime = t; } catch (e) {} }, { once: true });
          try { v.load(); } catch (e) {}
        }
      } catch (e) {}
    }
    window.__restoreStitchVideo = restoreSrc;
    HTMLMediaElement.prototype.play = function(){
      restoreSrc(this);
      return origPlay.apply(this, arguments);
    };
    function onScreen(el){
      var r = el.getBoundingClientRect();
      if (!el.isConnected || (r.width === 0 && r.height === 0)) return false;
      var cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    }
    function sweep(){
      try {
        var media = document.querySelectorAll('video, audio');
        for (var i = 0; i < media.length; i++) {
          if (!media[i].paused && !media[i].ended) return; // something is playing: leave everything alone
        }
        if (navigator.mediaSession) {
          try { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.metadata = null; } catch (e) {}
        }
        for (var j = 0; j < media.length; j++) {
          var v = media[j];
          if (v.tagName !== 'VIDEO' || v.srcObject || v.currentTime < 0.5 || !v.getAttribute('src')) continue;
          if (v.closest && v.closest('#call-screen, [id^="call-"]')) continue;
          if (onScreen(v)) continue;
          if (v.hasAttribute('data-thumb') && v.closest && v.closest('#overlay')) continue; // lesson/course videos keep their picture
          v.__stitchSrc = v.getAttribute('src');
          v.__stitchTime = v.currentTime;
          v.pause();
          v.removeAttribute('src');
          try { v.load(); } catch (e) {}
        }
      } catch (e) {}
    }
    function restoreVisible(){
      try {
        var all = document.querySelectorAll('video');
        for (var i = 0; i < all.length; i++) { if (all[i].__stitchSrc && !all[i].getAttribute('src') && onScreen(all[i])) restoreSrc(all[i]); }
      } catch (e) {}
    }
    var rvRaf = 0;
    function queueRestore(){ if (rvRaf) return; rvRaf = requestAnimationFrame(function(){ rvRaf = 0; restoreVisible(); }); }
    setInterval(function(){ restoreVisible(); sweep(); }, 2000);
    window.addEventListener('scroll', queueRestore, true);
    window.addEventListener('resize', queueRestore);
    document.addEventListener('pointerdown', function(e){ var t = e.target; if (t && t.tagName === 'VIDEO') restoreSrc(t); }, true);
    document.addEventListener('visibilitychange', function(){
      if (document.visibilityState === 'hidden') setTimeout(sweep, 400);
      else restoreVisible();
    });
  } catch (e) {}
})();

/* Keep the Messaging count honest: re-check it against the real conversations every few seconds, whenever the
   page comes back into view, and right after any tap (so it never shows a number that has nothing behind it). */
(function(){
  function tick(){
    try { if (typeof refreshMessagingBadges === 'function') refreshMessagingBadges(); } catch (e) {}
    try { if (typeof refreshNotifBadge === 'function') refreshNotifBadge(); } catch (e) {}
  }
  setInterval(tick, 4000);
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') tick(); });
  document.addEventListener('click', function(){ setTimeout(tick, 250); }, true);
})();

/* ---- Swipe-down to dismiss for share sheets (same feel as the comments panel) ----
   Drag the panel down from the handle or anywhere on it (unless a list inside is scrolled down).
   Past ~110px, or a quick flick, it slides off and closes through the sheet's own close handler
   (tapping its dim wrapper); otherwise it springs back. */
(function(){
  var SEL = '.share-sheet-panel';
  var st = null;
  function vScroller(el, panel){
    for (var n = el; n && n !== panel.parentElement; n = n.parentElement) {
      if (n.nodeType !== 1) continue;
      var oy = getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n;
    }
    return null;
  }
  document.addEventListener('touchstart', function(e){
    var t = e.touches && e.touches[0];
    var panel = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!t || !panel || e.touches.length > 1) { st = null; return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') { st = null; return; }
    st = { panel: panel, x: t.clientX, y: t.clientY, t0: Date.now(), dragging: false, dead: false, target: e.target, dy: 0 };
  }, { passive: true });
  // ---- Pull-up to a full page (post share sheet only: panels with data-expandable) ----
  // Drag the half sheet up and it grows into the full "Send as message" page (four-column contact
  // grid, same as the glimpse share); drag the full page down and it returns to the half sheet,
  // and a pull down on the half sheet closes it, like any other panel.
  var EASE = 'height .26s cubic-bezier(.22,1,.36,1)';
  function topGap(wrap){
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;visibility:hidden;padding-top:var(--top-safe-pad,20px);';
    wrap.appendChild(d);
    var v = parseFloat(getComputedStyle(d).paddingTop) || 20;
    d.remove();
    return v + 8;
  }
  function fullHeight(p){
    var w = p.parentElement;
    return Math.max(p.offsetHeight, w ? w.clientHeight - topGap(w) : p.offsetHeight);
  }
  function beginPull(p){
    if (!p.classList.contains('share-expanded')) { p.__h0 = p.offsetHeight; p.__mh = p.style.maxHeight; }
    p.classList.add('share-full');
    p.style.maxHeight = 'none';
    p.style.transition = 'none';
    p.style.height = (p.__h0 || p.offsetHeight) + 'px';
  }
  function expandTo(p, hE){
    p.style.transition = EASE;
    p.style.height = hE + 'px';
    setTimeout(function(){
      if (!p.isConnected) return;
      p.classList.add('share-expanded');
      p.style.transition = ''; p.style.height = ''; p.style.maxHeight = p.__mh || '';
    }, 280);
  }
  function collapseTo(p, h0){
    p.style.maxHeight = 'none';
    p.style.transition = 'none';
    p.style.height = p.offsetHeight + 'px';
    void p.offsetHeight;
    p.style.transition = EASE;
    p.style.height = h0 + 'px';
    setTimeout(function(){
      if (!p.isConnected) return;
      p.classList.remove('share-expanded'); p.classList.remove('share-full');
      p.style.transition = ''; p.style.height = ''; p.style.maxHeight = p.__mh || '';
    }, 280);
  }
  // Tapping the search box opens the full page too (the keyboard would otherwise cover the list)
  window.shareSheetExpand = function(el){
    var p = el && el.closest ? el.closest('.share-sheet-panel[data-expandable]') : null;
    if (!p || p.classList.contains('share-expanded') || p.classList.contains('share-full')) return;
    beginPull(p);
    void p.offsetHeight;
    expandTo(p, fullHeight(p));
  };

  document.addEventListener('touchmove', function(e){
    if (!st || st.dead) return;
    var t = e.touches && e.touches[0];
    if (!t) return;
    var dx = t.clientX - st.x, dy = t.clientY - st.y;
    var p = st.panel;
    if (!st.dragging) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      var sc = vScroller(st.target, p);
      if (Math.abs(dx) > Math.abs(dy)) { st.dead = true; return; }
      var exp = p.hasAttribute('data-expandable');
      var isFull = p.classList.contains('share-expanded');
      if (exp && !isFull && dy < 0) {                       // pull up from the half sheet
        st.mode = 'up';
        st.hE = fullHeight(p);
        beginPull(p);
        st.h0 = p.__h0;
      } else if (dy <= 0 || (sc && sc.scrollTop > 0)) {
        st.dead = true; return;
      } else if (exp && isFull) {                           // pull the full page back down
        st.mode = 'shrink';
        st.hE = p.offsetHeight;
        st.h0 = p.__h0 || Math.round(st.hE * 0.5);
        p.style.transition = 'none';
        p.style.height = st.hE + 'px';
      } else {
        st.mode = 'close';
        p.style.transition = 'none';
      }
      st.dragging = true;
    }
    if (st.mode === 'up') {
      st.dy = Math.max(0, -dy);
      p.style.height = Math.min(st.hE, st.h0 + st.dy) + 'px';
    } else if (st.mode === 'shrink') {
      st.dy = Math.max(0, dy);
      p.style.height = Math.max(st.h0, st.hE - st.dy) + 'px';
    } else {
      st.dy = Math.max(0, dy);
      p.style.transform = 'translateY(' + st.dy + 'px)';
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function end(){
    var s = st; st = null;
    if (!s || !s.dragging) return;
    var p = s.panel, dt = Math.max(1, Date.now() - s.t0);
    var flick = s.dy / dt > 0.6 && s.dy > 30;
    if (s.mode === 'up') {
      if (s.dy > 60 || flick) expandTo(p, s.hE); else collapseTo(p, s.h0);
      return;
    }
    if (s.mode === 'shrink') {
      if (s.dy > 110 || flick) collapseTo(p, s.h0);
      else {
        p.style.transition = EASE;
        p.style.height = s.hE + 'px';
        setTimeout(function(){ if (p.isConnected) { p.style.transition = ''; p.style.height = ''; } }, 280);
      }
      return;
    }
    if (s.dy > 110 || flick) {
      p.style.transition = 'transform .22s cubic-bezier(.4,0,.2,1)';
      p.style.transform = 'translateY(100%)';
      setTimeout(function(){
        var wrap = p.parentElement;
        if (wrap && p.isConnected) wrap.click();   // sheet's own tap-outside handler runs its close logic
        setTimeout(function(){ if (p.isConnected) { p.style.transition = ''; p.style.transform = ''; } }, 80);
      }, 200);
    } else {
      p.style.transition = 'transform .2s ease';
      p.style.transform = 'translateY(0)';
      setTimeout(function(){ p.style.transition = ''; p.style.transform = ''; }, 220);
    }
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });

  // Swiping on the dimmed area above the sheet also closes it (not only a tap there)
  var out = null;
  document.addEventListener('touchstart', function(e){
    var t = e.touches && e.touches[0];
    var el = e.target;
    out = null;
    if (!t || !el || el.nodeType !== 1 || e.touches.length > 1) return;
    if (el.closest && el.closest(SEL)) return;
    var kid = el.firstElementChild;
    var wrap = (el.querySelector && el.querySelector(':scope > ' + SEL)) ? el : null;
    if (wrap) out = { wrap: wrap, x: t.clientX, y: t.clientY, done: false };
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!out || out.done) return;
    var t = e.touches && e.touches[0];
    if (!t) return;
    if (Math.abs(t.clientX - out.x) > 8 || Math.abs(t.clientY - out.y) > 8) {
      out.done = true;
      if (out.wrap.isConnected) out.wrap.click();   // sheet's own tap-outside handler closes it
    }
  }, { passive: true });
  document.addEventListener('touchend', function(){ out = null; }, { passive: true });
})();


/* ---- Desktop back arrows: always pinned to the top-left of the page ----
   The round back button is position:fixed. If any parent has a transform / filter / contain etc.
   the browser measures "fixed" from that parent instead of the window, so the arrow drifts
   when the page changes (Workspace home, Tutor...). Neutralise those on the arrow's parents. */
(function(){
  var SEL = '#app-shell .ws-back, #app-shell #screen button[aria-label="Back"], #overlay button[aria-label="Back"], #overlay .wiz-back';
  var raf = 0;
  function breaksFixed(cs){
    return (cs.transform && cs.transform !== 'none') || (cs.filter && cs.filter !== 'none') ||
      (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.perspective && cs.perspective !== 'none') ||
      /transform|filter|perspective/.test(cs.willChange || '') || /paint|layout|strict|content/.test(cs.contain || '') ||
      (cs.containerType && cs.containerType !== 'normal');
  }
  function fix(){
    raf = 0;
    if (window.innerWidth < 1100) return;
    document.querySelectorAll(SEL).forEach(function(btn){
      for (var p = btn.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement){
        if (p.id === 'app-shell') break;
        var cs = getComputedStyle(p);
        if (!breaksFixed(cs)) continue;
        p.style.setProperty('transform','none','important');
        p.style.setProperty('filter','none','important');
        p.style.setProperty('backdrop-filter','none','important');
        p.style.setProperty('perspective','none','important');
        p.style.setProperty('will-change','auto','important');
        p.style.setProperty('contain','none','important');
        p.style.setProperty('container-type','normal','important');
      }
    });
  }
  function queue(){ if (!raf) raf = setTimeout(fix, 200); }
  function start(){
    var root = document.getElementById('app-shell') || document.body;
    new MutationObserver(queue).observe(root, { childList: true, subtree: true });
    window.addEventListener('resize', queue);
    queue();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();


/* ---- Swipe left / right on a main page to move to the next / previous tab (phones) ----
   The page follows the finger one-to-one, then (like Instagram / WhatsApp) the old page keeps
   gliding out while the next one slides in right behind it. A short flick is enough. */
(function(){
  var SEQ = [0, 1, 3, 4];              // Same order as the bar: Feed, Jobs, Chats, Profile. Workspace is on its own pill and is tap-only
  var EASE = 'cubic-bezier(0.22, 0.85, 0.28, 1)';   // fast start, long soft landing
  var sx = 0, sy = 0, ok = false, lock = null, drag = false, busy = false;
  var ox = 0, lt = 0, vx = 0, W = 0, scr = null, curX = 0, pts = [];
  function blocked(t){
    for (var el = t; el && el !== document.body; el = el.parentElement) {
      var tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'VIDEO' || tag === 'CANVAS') return true;
      if (el.isContentEditable) return true;
      if (el.hasAttribute) {
        if (el.hasAttribute('data-no-tab-swipe')) return true;
        // Elements with their own sideways gesture (galleries, video scrubbers, story/glimpse viewers) keep it.
        // Plain press handlers (e.g. long-press on a chat row) don't block swiping between tabs.
        var ts = el.getAttribute('ontouchstart');
        if (ts && /gallery|scrub|vpd|story|glimpse|swipe|drag|pull|slider|carousel/i.test(ts)) return true;
      }
      if (el.id === 'screen' || el.id === 'overlay') break;
      var cs = getComputedStyle(el), ox2 = cs.overflowX;
      if ((ox2 === 'auto' || ox2 === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
    }
    return false;
  }
  // Where the person is in the row: a tab number. Any open page or sheet (Notifications included) takes them out of the row.
  function here(){
    if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind) return null;
    if (typeof currentTab === 'undefined') return null;
    // Workspace has swipes of its own: you can swipe INTO it from Chats, but not out of it with this gesture
    return (currentTab === 0 || currentTab === 1 || currentTab === 3 || currentTab === 4) ? currentTab : null;
  }
  function surface(){
    return document.getElementById('screen');
  }
  function allowed(){
    if (window.innerWidth >= 1100) return false;
    if (here() === null) return false;
    var ov = document.getElementById('overlay');
    if (ov && !ov.classList.contains('hidden')) return false;
    if (document.getElementById('nb-sheet-wrap')) return false;
    var shell = document.getElementById('app-shell');
    if (shell && (shell.classList.contains('boot-locked') || shell.classList.contains('ws-locked'))) return false;
    if (document.querySelector('.modal:not(.hidden), [role="dialog"]:not(.hidden), #comment-sheet-panel, [id^="comment-sheet-panel-"]')) return false;
    return true;
  }
  function neighbour(dir){
    var h = here(), i = SEQ.indexOf(h);
    if (h === null || i < 0) return null;
    i += dir;
    return (i < 0 || i >= SEQ.length) ? null : SEQ[i];
  }
  // The Notifications page is centred with its own transform, so moving it has to keep that
  function tx(x, el){ return (el && el.id === 'overlay') ? 'translate3d(calc(-50% + ' + x + 'px),0,0)' : 'translate3d(' + x + 'px,0,0)'; }
  function setX(el, x){ curX = x; el.style.transform = x ? tx(x, el) : ''; }
  function goTo(t){ switchTab(t); }
  function clipX(on){
    var h = document.documentElement, b = document.body;
    h.style.overflowX = on ? 'hidden' : ''; b.style.overflowX = on ? 'hidden' : '';
  }
  function reset(){
    if (scr) { scr.style.transform = ''; scr.style.transition = ''; scr.style.willChange = ''; }
    clipX(false); busy = false; drag = false; curX = 0;
  }
  // A picture of the page being left, so it can slide away while the new one slides in
  function makeGhost(rect){
    var g = document.createElement('div');
    var bg = getComputedStyle(scr).backgroundColor;
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.body).backgroundColor;
    g.setAttribute('aria-hidden', 'true');
    g.className = 'tab-ghost';
    g.style.cssText = 'position:fixed;pointer-events:none;overflow:hidden;z-index:5;will-change:transform;' +
      'left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;background:' + bg + ';';
    var inner = document.createElement('div');
    inner.style.cssText = 'width:100%;height:' + rect.height + 'px;transform:translateY(' + (-scr.scrollTop) + 'px);';
    for (var n = scr.firstChild; n; n = n.nextSibling) inner.appendChild(n.cloneNode(true));
    // Keep the ids on the copy: much of the dark-mode styling (headers, title bars) is matched by id, so a copy
    // without ids drew light headers. The real page comes first in the document, so lookups still find it.
    // No second set of playing videos:
    Array.prototype.forEach.call(inner.querySelectorAll('video,audio'), function(m){
      m.removeAttribute('autoplay'); m.preload = 'none'; m.muted = true; try { m.pause(); } catch (err) {}
    });
    g.appendChild(inner);
    // Next to #screen (not on <body>) so the dark-mode rules that are scoped to the app shell also style this copy
    (scr.parentNode || document.body).appendChild(g);
    try {
      var gr = g.getBoundingClientRect();
      if (Math.abs(gr.left - rect.left) > 1 || Math.abs(gr.top - rect.top) > 1) {
        g.style.left = (rect.left - (gr.left - rect.left)) + 'px';
        g.style.top = (rect.top - (gr.top - rect.top)) + 'px';
      }
    } catch (err) {}
    return g;
  }
  function run(anims, ms, after){
    var finished = false;
    function fin(){ if (finished) return; finished = true; try { after(); } catch (err) {} }
    anims.forEach(function(a, i){ if (i === 0) a.onfinish = fin; });
    setTimeout(fin, ms + 450);   // safety net if the browser never reports the end
  }
  // Smooth return to the start (the page itself never bounces; the tab in the bar does)
  function snapBack(d){
    busy = true;
    if (typeof scr.animate !== 'function') { reset(); return; }
    scr.style.transform = '';
    var a = scr.animate([{ transform: tx(d, scr), easing: EASE }, { transform: tx(0, scr) }], { duration: 260 });
    run([a], 260, reset);
  }
  // Pulling past the first or last page: the page stretches a little and gets harder to pull (rubber band)
  function rubber(d){ var r = Math.abs(d), w = W || window.innerWidth; return (d < 0 ? -1 : 1) * (r * 0.38) / (1 + r / w); }
  function commit(target, d){
    busy = true;
    var sgn = d < 0 ? -1 : 1;
    scr.style.transform = ''; scr.style.willChange = '';
    var rect = scr.getBoundingClientRect();
    try { if (window.haptic) window.haptic('light'); } catch (err) {}
    if (typeof scr.animate !== 'function') { reset(); goTo(target); return; }
    var ghost = makeGhost(rect);
    ghost.style.transform = tx(d);
    try { goTo(target); } catch (err) { ghost.remove(); reset(); return; }
    var ns = document.getElementById('screen') || scr;
    var w = rect.width || W || window.innerWidth;
    var remaining = Math.max(w - Math.abs(d), 40);
    var dur = Math.round(Math.max(210, Math.min(380, remaining / Math.max(Math.abs(vx), 1.0))));
    // The pages glide straight across and stop; the new tab in the bar gives the bounce
    var total = dur;
    var aOld = ghost.animate([{ transform: tx(d), easing: EASE }, { transform: tx(sgn * w) }], { duration: total, fill: 'forwards' });
    var aNew = ns.animate([{ transform: tx(d - sgn * w, ns), easing: EASE }, { transform: tx(0, ns) }], { duration: total });
    try { if (window.__navBounceTab) window.__navBounceTab(target); } catch (err) {}
    run([aNew, aOld], total, function(){ if (ghost.parentNode) ghost.parentNode.removeChild(ghost); scr = ns; reset(); });
  }
  document.addEventListener('touchstart', function(e){
    ok = false; drag = false; lock = null;
    if (busy || e.touches.length !== 1) return;
    scr = surface();
    if (!scr || !scr.contains(e.target)) return;
    if (!allowed() || blocked(e.target)) return;
    var t = e.touches[0];
    sx = t.clientX; sy = t.clientY; lt = e.timeStamp; vx = 0; ox = 0; ok = true; pts = [{ t: e.timeStamp, x: t.clientX }];
    W = scr.clientWidth || window.innerWidth;
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!ok) return;
    if (e.touches.length !== 1) { if (drag) { ok = false; snapBack(curX); } else ok = false; return; }
    var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (lock === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        lock = 'x'; drag = true; ox = dx;          // start from zero so the page doesn't jump
        scr.style.willChange = 'transform'; clipX(true);
      } else { lock = 'y'; ok = false; return; }   // it's a scroll, leave it alone
    }
    if (e.cancelable) e.preventDefault();
    // Speed = distance over the last ~100ms of finger movement (measured on the touch's own clock)
    lt = e.timeStamp; pts.push({ t: lt, x: t.clientX });
    while (pts.length > 2 && lt - pts[0].t > 100) pts.shift();
    var span = lt - pts[0].t; vx = span > 0 ? (t.clientX - pts[0].x) / span : 0;
    var d = dx - ox;
    if (neighbour(d < 0 ? 1 : -1) === null) d = rubber(d);   // nothing that way (Feed's left, Profile's right): it stretches and springs back
    setX(scr, d);
  }, { passive: false });
  function onEnd(e){
    if (!ok) return; ok = false;
    if (!drag) return;
    drag = false;
    var d = curX;
    if (e.timeStamp - lt > 90) vx = 0;             // finger rested before lifting: no fling
    var target = neighbour(d < 0 ? 1 : -1);
    var far = Math.abs(d) > W * 0.25;
    var flick = Math.abs(vx) > 0.35 && Math.abs(d) > 16 && ((vx < 0) === (d < 0));
    if (e.type !== 'touchcancel' && target !== null && (far || flick) && allowed()) commit(target, d);
    else snapBack(d);
  }
  document.addEventListener('touchend', onEnd, { passive: true });
  document.addEventListener('touchcancel', onEnd, { passive: true });
})();

/* Keeps --scrim-top / --scrim-left at the bottom edge of the page header and the right edge of the nav bar, so blurred scrims never cover them */
(function(){
  var raf=0;
  function sync(){
    try{
      var de=document.documentElement, wide=window.innerWidth>=1100;
      var h=document.querySelector('#overlay:not(.hidden) .ws-dcrumb, #overlay:not(.hidden) .ws-hdr, #overlay:not(.hidden) .ar-top');
      var t=h?Math.max(0,Math.round(h.getBoundingClientRect().bottom)):0;
      var n=document.getElementById('desktop-nav'), l=0;
      if(n){ var cs=getComputedStyle(n); if(cs.display!=='none'&&cs.visibility!=='hidden'){ var r=n.getBoundingClientRect(); if(r.width>0) l=Math.max(0,Math.round(r.right)); } }
      de.style.setProperty('--scrim-top',(wide&&t>0?t:0)+'px');
      de.style.setProperty('--scrim-left',(wide?l:0)+'px');
    }catch(e){}
  }
  function later(){ if(raf) return; raf=setTimeout(function(){ raf=0; sync(); }, 120); }
  window.scrimTopSync=sync;
  function start(){
    new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',later);
    sync();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();

/* ---- Button feedback helpers: busy label, "Copied", shake, why-disabled, hold-to-confirm ---- */
(function(){
  var reduce = function(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  var buzz = function(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
  // Text-only working state for a button. stitchBusy(btn, 'Redeeming') starts it, stitchBusy(btn, null) puts the original back
  window.stitchBusy = function(el, label){
    if (!el) return;
    if (label) {
      if (el.dataset.busyOrig === undefined) { el.dataset.busyOrig = el.innerHTML; el.style.minWidth = el.offsetWidth + 'px'; }
      el.textContent = label;
      el.classList.add('btn-busy');
      el.setAttribute('aria-busy', 'true');
      // Fast actions finish before the spinner ever shows; it only appears after 300ms
      el.setAttribute('data-busy-wait', '');
      clearTimeout(el.__busyWaitT);
      el.__busyWaitT = setTimeout(function(){ el.removeAttribute('data-busy-wait'); }, 300);
    } else if (el.dataset.busyOrig !== undefined) {
      clearTimeout(el.__busyWaitT); el.removeAttribute('data-busy-wait');
      el.innerHTML = el.dataset.busyOrig;
      delete el.dataset.busyOrig;
      el.style.minWidth = '';
      el.classList.remove('btn-busy');
      el.removeAttribute('aria-busy');
    }
  };
  // The control itself says "Copied" for a moment, then goes back. done() runs once the word has been seen
  window.stitchCopied = function(el, done){
    if (!el) { if (done) done(); return; }
    if (el.__copiedT) clearTimeout(el.__copiedT);
    else { el.__copiedHtml = el.innerHTML; el.style.minWidth = el.offsetWidth + 'px'; }
    el.textContent = 'Copied';
    el.classList.add('btn-copied');
    buzz(12);
    el.__copiedT = setTimeout(function(){
      el.innerHTML = el.__copiedHtml; el.style.minWidth = ''; el.classList.remove('btn-copied'); el.__copiedT = null;
    }, 1400);
    if (done) setTimeout(done, 700);
  };
  // The row's icon blurs out into a tick (and pulses once), then goes back
  window.stitchIconTick = function(btn){
    var ic = btn && btn.firstElementChild; if (!ic || ic.__tickT) return;
    var orig = ic.innerHTML, orig_c = ic.style.color;
    var tick = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var t = reduce() ? '' : 'opacity .16s ease, filter .16s ease, transform .16s ease';
    ic.style.transition = t;
    var swap = function(html, color){
      ic.style.opacity = '0'; ic.style.filter = 'blur(3px)'; ic.style.transform = 'scale(.7)';
      setTimeout(function(){
        ic.innerHTML = html; ic.style.color = color;
        ic.style.opacity = '1'; ic.style.filter = 'blur(0)'; ic.style.transform = 'scale(1.12)';
        setTimeout(function(){ ic.style.transform = 'scale(1)'; }, 160);
      }, reduce() ? 0 : 160);
    };
    swap(tick, '#16a34a');
    ic.__tickT = setTimeout(function(){ swap(orig, orig_c); setTimeout(function(){ ic.__tickT = null; }, 400); }, 1100);
  };
  window.stitchShake = function(el){
    if (!el) return;
    buzz([40, 30, 40]);
    if (reduce()) return;
    el.classList.remove('stitch-shake'); void el.offsetWidth; el.classList.add('stitch-shake');
    setTimeout(function(){ el.classList.remove('stitch-shake'); }, 520);
  };
  // One short line next to a control, for a tap that can't do anything yet (says why)
  window.stitchWhy = function(el, msg, title){
    // The reason comes through the app's own notification (the banner that drops from the top), not a bubble on the page
    if (typeof pushInAppNotification === 'function') { buzz(15); pushInAppNotification(title || 'Not yet', msg); return; }
    var old = document.getElementById('stitch-why'); if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'stitch-why'; d.className = 'stitch-why'; d.setAttribute('role', 'status'); d.textContent = msg;
    document.body.appendChild(d);
    var r = (el && el.getBoundingClientRect) ? el.getBoundingClientRect() : { left: window.innerWidth / 2, width: 0, top: window.innerHeight / 2, bottom: window.innerHeight / 2 };
    var w = d.offsetWidth, h = d.offsetHeight;
    var left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    var top = r.top - h - 8; if (top < 12) top = r.bottom + 8;
    d.style.left = left + 'px'; d.style.top = top + 'px';
    requestAnimationFrame(function(){ d.classList.add('show'); });
    clearTimeout(window.__stitchWhyT);
    window.__stitchWhyT = setTimeout(function(){ d.classList.remove('show'); setTimeout(function(){ d.remove(); }, 200); }, 2800);
    buzz(15);
  };
  // Hold to confirm: the button fills while held and says "keep holding"; letting go early cancels with a small wobble.
  // Optional on the button: data-hold-label (while holding) and data-hold-done (once it goes through)
  function holdClear(el){
    if (el.__holdT) { clearTimeout(el.__holdT); el.__holdT = null; }
    (el.__holdTicks || []).forEach(clearTimeout); el.__holdTicks = null;
  }
  function holdSpan(el){ return el.querySelector('span') || el; }
  window.stitchHoldReset = function(el){
    if (!el) return;
    holdClear(el);
    el.classList.remove('holding', 'hold-done');
    if (el.__holdLabel !== undefined) { holdSpan(el).textContent = el.__holdLabel; el.__holdLabel = undefined; }
  };
  window.stitchHoldStart = function(ev, el, ms, onDone){
    if (!el || (ev && ev.button > 0) || el.classList.contains('hold-done')) return;
    holdClear(el);
    var span = holdSpan(el);
    if (el.__holdLabel === undefined) el.__holdLabel = span.textContent;
    var l1 = el.getAttribute('data-hold-label'); if (l1) span.textContent = l1;
    el.style.setProperty('--hold-ms', ms + 'ms');
    el.classList.remove('hold-cancel'); el.classList.add('holding');
    buzz(8);
    el.__holdTicks = [setTimeout(function(){ buzz(10); }, ms * .33), setTimeout(function(){ buzz(14); }, ms * .66)];
    el.__holdT = setTimeout(function(){
      holdClear(el);
      el.classList.remove('holding'); el.classList.add('hold-done');
      var l2 = el.getAttribute('data-hold-done'); if (l2) span.textContent = l2;
      buzz([30, 20, 30]);
      try { onDone(); } catch (e) { console.warn(e); }
      // If nothing took over (it failed or was cancelled), the button goes back to normal
      setTimeout(function(){ if (el.isConnected) window.stitchHoldReset(el); }, 2600);
    }, ms);
  };
  window.stitchHoldEnd = function(el){
    if (!el || !el.__holdT) return;           // not holding, or already went through
    holdClear(el);
    el.classList.remove('holding');
    if (el.__holdLabel !== undefined) { holdSpan(el).textContent = el.__holdLabel; el.__holdLabel = undefined; }
    if (!reduce()) { el.classList.remove('hold-cancel'); void el.offsetWidth; el.classList.add('hold-cancel'); setTimeout(function(){ el.classList.remove('hold-cancel'); }, 400); }
    buzz(6);
  };
  window.stitchHoldKey = function(ev, el, ms, onDone){
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    ev.preventDefault();
    if (ev.repeat) return;
    window.stitchHoldStart(ev, el, ms, onDone);
  };
})();

/* ---- Slide to confirm + "says why it's gray" for disabled buttons ---- */
(function(){
  var buzz = function(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
  var esc = function(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  // stitchSlideHTML({ id, cls, label, go: 'fn(this)', why }) -> a track with a thumb you drag across to confirm.
  // `why` (optional) makes it gray: tapping or sliding shows that line instead of going ahead.
  window.stitchSlideHTML = function(o){
    o = o || {};
    var off = !!o.why;
    return '<div' + (o.id ? ' id="' + esc(o.id) + '"' : '') + ' class="slide-confirm ' + esc(o.cls || '') + '" role="button" tabindex="0"' +
      ' aria-label="' + esc(o.label) + '. Press Enter to confirm."' + (off ? ' aria-disabled="true"' : '') +
      ' data-sc-go="' + esc(o.go || '') + '" data-sc-reveal="' + esc(o.reveal || '') + '" data-sc-ready="' + esc(o.ready || '') + '"' + (off ? ' data-sc-why="' + esc(o.why) + '"' + (o.whyTitle ? ' data-sc-why-title="' + esc(o.whyTitle) + '"' : '') : '') + '>' +
      '<span class="sc-fill"><span class="sc-reveal"></span></span>' +
      '<span class="sc-label">' + esc(o.label) + '</span>' +
      '<span class="sc-thumb" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>' +
      '</div>';
  };
  // The page's security policy has no 'unsafe-eval', so the action can't be run with new Function().
  // A plain call like "payStart(this)" is looked up by name; anything else goes through an inline handler, which is allowed.
  function run(box){
    var code = (box.getAttribute('data-sc-go') || '').trim(); if (!code) return;
    var m = code.match(/^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(\s*(this)?\s*\)\s*;?$/);
    if (m) {
      var fn = m[1].split('.').reduce(function(o, k){ return o && o[k]; }, window);
      if (typeof fn === 'function') { try { fn.call(window, m[2] ? box : undefined); } catch (e) { console.warn(e); } return; }
    }
    try { box.setAttribute('onclick', code); box.click(); } catch (e) { console.warn(e); }
    box.removeAttribute('onclick');
  }
  function why(box){
    if (typeof stitchWhy === 'function') stitchWhy(box, box.getAttribute('data-sc-why'), box.getAttribute('data-sc-why-title') || undefined);
    if (typeof stitchShake === 'function') stitchShake(box);
  }
  var drag = null;
  document.addEventListener('pointerdown', function(e){
    var th = e.target.closest && e.target.closest('.sc-thumb'); if (!th) return;
    var box = th.closest('.slide-confirm'); if (!box || box.classList.contains('btn-busy')) return;
    if (box.getAttribute('aria-disabled') === 'true') { why(box); return; }
    var pad = 4, max = Math.max(1, box.clientWidth - th.offsetWidth - pad * 2);
    drag = { box: box, th: th, x0: e.clientX, max: max, x: 0 };
    box.classList.add('sc-drag');
    try { th.setPointerCapture(e.pointerId); } catch (err) {}
    buzz(6);
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('pointermove', function(e){
    if (!drag) return;
    var x = Math.max(0, Math.min(drag.max, e.clientX - drag.x0));
    if (x > 8 && drag.x < drag.max * .5 && x >= drag.max * .5) buzz(5);
    drag.x = x;
    drag.th.style.transform = 'translateX(' + x + 'px)';
    var f = drag.box.querySelector('.sc-fill'); if (f) f.style.width = (x + drag.th.offsetWidth + 4) + 'px';
    var l = drag.box.querySelector('.sc-label'); if (l) l.style.opacity = String(Math.max(0, 1 - x / (drag.max * .15)));
    var rv = drag.box.querySelector('.sc-reveal');
    if (rv) rv.textContent = x >= drag.max * .85 ? (drag.box.getAttribute('data-sc-ready') || '') : (x > 44 ? (drag.box.getAttribute('data-sc-reveal') || '') : '');
  });
  function release(){
    if (!drag) return;
    var d = drag; drag = null;
    d.box.classList.remove('sc-drag');
    if (d.x >= d.max * .85) {
      d.th.style.transform = 'translateX(' + d.max + 'px)';
      buzz([30, 20, 30]);
      run(d.box);
      // If nothing took over (cancelled, error), the thumb slides home again
      setTimeout(function(){ if (d.box.isConnected && !d.box.classList.contains('btn-busy')) reset(d.box); }, 900);
    } else {
      reset(d.box);
    }
  }
  function reset(box){
    var th = box.querySelector('.sc-thumb'), f = box.querySelector('.sc-fill'), l = box.querySelector('.sc-label');
    var rv = box.querySelector('.sc-reveal'); if (rv) rv.textContent = '';
    if (th) th.style.transform = '';
    if (f) f.style.width = '';
    if (l) l.style.opacity = '';
  }
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  // Keyboard: Enter / Space confirms straight away
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var box = e.target.closest && e.target.closest('.slide-confirm'); if (!box || box.classList.contains('btn-busy')) return;
    e.preventDefault();
    if (box.getAttribute('aria-disabled') === 'true') { why(box); return; }
    run(box);
  });

  // Gray buttons with a data-why: a tap on one says why it can't go yet. A disabled button swallows its own
  // taps, so this looks at what is under the finger instead of waiting for the button's click.
  var lastWhy = 0;
  document.addEventListener('pointerup', function(e){
    if (drag || e.target.closest && e.target.closest('.slide-confirm')) return;
    var now = Date.now(); if (now - lastWhy < 400) return;
    var els = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [e.target];
    for (var i = 0; i < els.length; i++) {
      var b = els[i];
      if (b.nodeType === 1 && b.hasAttribute && b.hasAttribute('data-why') && (b.disabled || b.getAttribute('aria-disabled') === 'true')) {
        lastWhy = now;
        if (typeof stitchWhy === 'function') stitchWhy(b, b.getAttribute('data-why'));
        if (typeof stitchShake === 'function') stitchShake(b);
        return;
      }
    }
  }, true);
})();

/* ---- Copy helpers: the tapped button itself says "Copied" when it has a word on it ---- */
(function(){
  // The button that was just tapped (only valid straight from an inline onclick, before any await)
  window.stitchEventBtn = function(){
    try {
      var ev = window.event; if (!ev) return null;
      var t = ev.currentTarget || ev.target;
      return (t && t.closest) ? (t.closest('button,[role="button"],a') || t) : null;
    } catch (e) { return null; }
  };
  // Icon-only buttons have no room for a word, so they keep the notification instead
  window.stitchCopiedOr = function(btn, fallback){
    var txt = btn && btn.isConnected ? String(btn.textContent || '').trim() : '';
    if (txt && txt.length < 40 && typeof stitchCopied === 'function') stitchCopied(btn);
    else if (fallback) fallback();
  };
})();

/* ---- Switches: the screen is redrawn on every tap, so the new knob is put back where the old one was and then slid across ---- */
(function(){
  var snap = null;
  // The whole page, not only the overlay: chat and collaboration info pages live outside it
  function root(){ return document; }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button');
    if (!b || !b.querySelector('[data-sw]')) { snap = null; return; }
    var nodes = Array.prototype.slice.call(root().querySelectorAll('[data-sw]'));
    snap = { nodes: nodes, states: nodes.map(function(n){ return n.getAttribute('data-sw'); }) };
  }, true);
  // Runs after the button's own handler, which has already redrawn the screen but nothing is painted yet
  document.addEventListener('click', function(){
    if (!snap) return;
    var s = snap; snap = null;
    var now = Array.prototype.slice.call(root().querySelectorAll('[data-sw]'));
    now.forEach(function(n, i){
      if (i >= s.states.length || s.nodes.indexOf(n) > -1) return;      // same knob still on screen: it animates by itself
      var was = s.states[i], is = n.getAttribute('data-sw');
      if (was === is) return;
      var x = parseInt(n.getAttribute('data-swx'), 10) || 20;
      var final = n.style.transform, trans = n.style.transition;
      n.style.transition = 'none';
      n.style.transform = was === '1' ? 'translateX(' + x + 'px)' : 'translateX(0)';
      void n.offsetWidth;
      n.style.transition = trans;
      n.style.transform = final;
      n.classList.add('sw-go');
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
      setTimeout(function(){ n.classList.remove('sw-go'); }, 550);
    });
  });
})();

/* ---- CSS switches (collaboration settings, live files, quizzes): a little stretch on every flip, like Settings ---- */
(function(){
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('.cw-tog, .op-tg, .lw-tog, .cqi-tg');
    if (!t) return;
    var el = t.classList.contains('lw-tog') ? t.querySelector('i') : t;
    if (!el) return;
    setTimeout(function(){
      el.classList.remove('sw-go'); void el.offsetWidth; el.classList.add('sw-go');
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
      setTimeout(function(){ el.classList.remove('sw-go'); }, 550);
    }, 0);
  }, true);
})();


// ---- Desktop: pill rows that are too wide keep the pills that fit and gather the rest into one "More" pill ----
(function(){
  var SEL = '.fn-chips, #inbox-filterbar-row, .mg-pills, #career-tabs-scroller, .pill-bleed';
  var MIN_PILLS = 4;
  function closeMenu(){ var m = document.getElementById('pill-more-menu'); if (m) m.remove(); var bg = document.getElementById('pill-more-bg'); if (bg) bg.remove(); }
  function pillsOf(row){
    var out = [];
    for (var i = 0; i < row.children.length; i++) {
      var c = row.children[i];
      if (c.classList && c.classList.contains('pill-more')) continue;
      if (c.tagName !== 'BUTTON') return null;      // not a plain row of pills: leave it alone
      out.push(c);
    }
    return out;
  }
  function openMenu(btn, hidden){
    closeMenu();
    var r = btn.getBoundingClientRect();
    var bg = document.createElement('div'); bg.id = 'pill-more-bg'; bg.onclick = closeMenu;
    var m = document.createElement('div'); m.id = 'pill-more-menu'; m.setAttribute('role', 'menu');
    hidden.forEach(function(h){
      var it = document.createElement('button'); it.type = 'button'; it.setAttribute('role', 'menuitem');
      it.className = 'pill-more-item' + (h.classList.contains('on') ? ' on' : '');
      it.textContent = (h.textContent || '').trim();
      it.onclick = function(e){ e.stopPropagation(); closeMenu(); h.click(); };
      m.appendChild(it);
    });
    document.body.appendChild(bg); document.body.appendChild(m);
    var w = m.offsetWidth, left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    var top = r.bottom + 8; if (top + m.offsetHeight > window.innerHeight - 12) top = Math.max(12, r.top - m.offsetHeight - 8);
    m.style.left = left + 'px'; m.style.top = top + 'px';
  }
  function reset(row){
    if (row.__more) { row.__more.remove(); row.__more = null; }
    for (var i = 0; i < row.children.length; i++) { var c = row.children[i]; if (c.hasAttribute && c.hasAttribute('data-pm-hidden')) { c.removeAttribute('data-pm-hidden'); c.style.removeProperty('display'); } }
  }
  function fit(row){
    var pills = pillsOf(row);
    if (!pills || pills.length < MIN_PILLS) { if (row.__more || row.__sig) { reset(row); row.__sig = null; } return; }
    if (!row.offsetParent || !row.clientWidth) return;
    var sig = row.clientWidth + '|' + pills.map(function(p){ return (p.textContent || '').trim() + (p.classList.contains('on') ? '*' : ''); }).join(',');
    if (row.__sig === sig && (!row.__hasMore || (row.__more && row.__more.isConnected))) return;
    reset(row);
    var cs = getComputedStyle(row), gap = parseFloat(cs.columnGap || cs.gap) || 8, avail = row.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - 2;
    var widths = pills.map(function(p){ return p.offsetWidth; });
    var total = widths.reduce(function(a, w){ return a + w; }, 0) + gap * (pills.length - 1);
    row.__sig = sig; row.__hasMore = false;
    if (total <= avail) return;
    var more = document.createElement('button');
    more.type = 'button';
    var model = pills.filter(function(p){ return !p.classList.contains('on'); })[0] || pills[0];
    more.className = model.className.replace(/\bon\b/g, '').trim() + ' pill-more';
    more.innerHTML = 'More <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin-left:4px;vertical-align:-2px"><path d="M6 9l6 6 6-6"/></svg>';
    row.appendChild(more);
    var moreW = more.offsetWidth + gap, used = 0, keep = 0;
    for (var i = 0; i < pills.length; i++) {
      var nextUsed = used + widths[i] + (i ? gap : 0);
      if (nextUsed + moreW > avail) break;
      used = nextUsed; keep = i + 1;
    }
    if (keep < 1) keep = 1;
    var hidden = pills.slice(keep);
    hidden.forEach(function(h){ h.setAttribute('data-pm-hidden', '1'); h.style.setProperty('display', 'none', 'important'); });
    if (hidden.some(function(h){ return h.classList.contains('on'); })) more.classList.add('on');
    more.onclick = function(e){ e.preventDefault(); e.stopPropagation(); if (document.getElementById('pill-more-menu')) closeMenu(); else openMenu(more, hidden); };
    row.__more = more; row.__hasMore = true;
  }
  function enhance(){
    document.querySelectorAll('.pill-arrow').forEach(function(b){ b.remove(); });
    if (window.innerWidth < 1100) { document.querySelectorAll(SEL).forEach(function(r){ if (r.__hasMore) { reset(r); r.__sig = null; r.__hasMore = false; } }); closeMenu(); return; }
    document.querySelectorAll(SEL).forEach(function(row){
      if (row.id && row.id.indexOf('share-grid') > -1) return;
      /* Messaging keeps every pill: the ones that do not fit drop onto a second row (see the wrap rule in styles.css) */
      if (row.id === 'inbox-filterbar-row' || row.classList.contains('mg-pills')) { if (row.__more || row.__sig) { reset(row); row.__sig = null; row.__hasMore = false; } return; }
      try { fit(row); } catch (e) {}
    });
  }
  window.addEventListener('resize', enhance);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('scroll', closeMenu, true);
  setInterval(enhance, 500);
  document.addEventListener('DOMContentLoaded', enhance);
})();

/* ---- Rolling numbers ----
   Any element with a data-roll attribute counts up to the figure it already shows (money, whole numbers, percentages).
   data-roll="some-key" rolls once per figure per session (so a re-render does not replay it); data-roll="" rolls every time it appears.
   Skipped when the person prefers reduced motion. The final text is always put back exactly as it was drawn. */
(function(){
  if (window.__stitchRollInit) return;
  window.__stitchRollInit = true;
  var seen = {};
  function reduced(){ try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function roll(el){
    if (!el || el.__rolled) return;
    el.__rolled = true;
    var final = el.textContent;
    var m = /^([^0-9]*)([0-9][0-9,]*)(\.[0-9]+)?([\s\S]*)$/.exec(final);
    if (!m || reduced()) return;
    var key = el.getAttribute('data-roll');
    if (key) { if (seen[key] === final) return; seen[key] = final; }
    var dec = m[3] ? m[3].length - 1 : 0;
    var commas = m[2].indexOf(',') !== -1;
    var target = parseFloat(m[2].replace(/,/g, '') + (m[3] || ''));
    if (!isFinite(target) || target <= 0) return;
    var fmt = function(v){
      return commas ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
    };
    el.style.fontVariantNumeric = 'tabular-nums';
    var start = null, dur = 900;
    function frame(t){
      if (!el.isConnected) return;
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      if (p < 1) { el.textContent = m[1] + fmt(target * e) + m[4]; requestAnimationFrame(frame); }
      else el.textContent = final;
    }
    el.textContent = m[1] + fmt(0) + m[4];
    requestAnimationFrame(frame);
  }
  function scan(node){
    if (!node || node.nodeType !== 1) return;
    if (node.hasAttribute && node.hasAttribute('data-roll')) roll(node);
    if (node.querySelectorAll) { var list = node.querySelectorAll('[data-roll]'); for (var i = 0; i < list.length; i++) roll(list[i]); }
  }
  function start(){
    try {
      new MutationObserver(function(muts){
        for (var i = 0; i < muts.length; i++) for (var j = 0; j < muts[i].addedNodes.length; j++) scan(muts[i].addedNodes[j]);
      }).observe(document.body, { childList: true, subtree: true });
      scan(document.body);
    } catch (e) {}
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();


/* ===== Header icon margin alignment (phones) =====
   Every header bar (chat, Workspace, overlay pages, floating Workspace nav) keeps its outermost icons on the same 20px page margin.
   Icons are drawn inside their button with different amounts of empty space around the visible lines (the arrow, the three dots
   and the three dashes all differ), so CSS padding alone can never land them on the margin. This measures the visible ink of the
   leftmost and rightmost icon in each header and nudges it (and the icons grouped beside it) so the ink sits exactly on the margin,
   never outside it. Phones only; the desktop layouts are untouched. */
(function(){
  var EDGE = 20, MAX_PHONE = 1099, ROWS = '.cv-wa-head, .ws-hdr, .ws-fl-in, .ov-sticky-head, .ov-dcrumb-hdr, .wiz-top, .sa-top';
  var GROUPS = '.ws-hdr-bare, .ws-hdr-r, .cv-wa-acts, #topbar-icons, .mg-duo';
  var raf = 0;

  function visible(el){
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function inkOf(btn){
    var svg = btn.querySelector('svg'); if (!svg) return null;
    var els = svg.querySelectorAll('path,line,polyline,polygon,circle,ellipse,rect'), l = 1e9, r = -1e9, n = 0;
    for (var i = 0; i < els.length; i++){
      var el = els[i]; if (el.closest('defs,mask,clipPath')) continue;
      var cs = getComputedStyle(el), hasStroke = cs.stroke && cs.stroke !== 'none', hasFill = cs.fill && cs.fill !== 'none';
      if (!hasStroke && !hasFill) continue;
      var b = el.getBoundingClientRect(); if (!b.width && !b.height) continue;
      var half = hasStroke ? (parseFloat(cs.strokeWidth) || 0) / 2 : 0;
      l = Math.min(l, b.left - half); r = Math.max(r, b.right + half); n++;
    }
    return n ? { l: l, r: r } : null;
  }
  function iconButtons(row){
    var out = [], bs = row.querySelectorAll('button, a[role="button"]');
    for (var i = 0; i < bs.length; i++){
      var b = bs[i];
      if (!b.querySelector('svg') || (b.textContent || '').trim().length) continue;
      if (b.closest('.cv-wa-main, [id^="convo-options"], .convo-sheet')) continue;
      var r = b.getBoundingClientRect(); if (r.width > 72 || !visible(b)) continue;
      out.push(b);
    }
    return out;
  }
  function shiftTarget(btn, side){
    var g = btn.parentElement && btn.parentElement.matches(GROUPS) ? btn.parentElement : null;
    return g || btn;
  }
  /* The empty space inside an icon button is a few pixels, never more. A bigger "correction" can only come from a bad
     measurement (a page mid-slide, a header being swapped), so it is ignored instead of throwing the icons across the bar. */
  var MAX_NUDGE = 24;
  function nudge(el, delta){
    var cur = parseFloat(el.getAttribute('data-edge-dx') || '0') || 0, nx = Math.round((cur + delta) * 10) / 10;
    if (Math.abs(nx) > MAX_NUDGE) nx = 0;
    el.setAttribute('data-edge-dx', String(nx));
    el.style.translate = nx ? (nx + 'px 0') : '';
  }
  /* A header inside a page that is still sliding in (tab change) or fading is not at its resting spot, so measuring it
     now would nudge the icons by the wrong amount (the bell and menu ended up on top of the title). Wait until it settles. */
  var settleTries = 0;
  function moving(row){
    try {
      var all = document.getAnimations ? document.getAnimations() : [];
      for (var k = 0; k < all.length; k++){
        var a = all[k], t = a.effect && a.effect.target;
        if (a.playState === 'running' && t && t.contains && t.contains(row) && a.effect.getComputedTiming().iterations !== Infinity) return true;
      }
    } catch (e) {}
    return false;
  }
  function align(){
    raf = 0;
    var sawMoving = false;
    var W = document.documentElement.clientWidth || window.innerWidth;
    var rows = document.querySelectorAll(ROWS), i, j;
    if (W > MAX_PHONE) {   /* desktop: remove anything a phone layout added */
      var done = document.querySelectorAll('[data-edge-dx]');
      for (i = 0; i < done.length; i++){ done[i].style.translate = ''; done[i].removeAttribute('data-edge-dx'); }
      return;
    }
    for (i = 0; i < rows.length; i++){
      var row = rows[i]; if (!visible(row)) continue;
      if (moving(row)) { sawMoving = true; continue; }
      var rr = row.getBoundingClientRect(); if (rr.width < W * 0.8) continue;   /* only full-width bars */
      var btns = iconButtons(row); if (!btns.length) continue;
      var left = null, right = null, lb = 1e9, rb = -1e9;
      for (j = 0; j < btns.length; j++){
        var r = btns[j].getBoundingClientRect();
        if (r.left < lb) { lb = r.left; left = btns[j]; }
        if (r.right > rb) { rb = r.right; right = btns[j]; }
      }
      /* only icons that really are at an end of the bar (within 80px of the screen edge) */
      if (left && lb < 80){
        var k = inkOf(left); if (k) nudge(shiftTarget(left), EDGE - k.l);
      }
      if (right && right !== left && rb > W - 80){
        var k2 = inkOf(right); if (k2) nudge(shiftTarget(right), (W - EDGE) - k2.r);
      }
    }
    if (sawMoving && settleTries++ < 40) setTimeout(queue, 90); else if (!sawMoving) settleTries = 0;
  }
  function queue(){ if (!raf) raf = requestAnimationFrame(align); }
  function start(){
    try {
      new MutationObserver(function(muts){
        for (var i = 0; i < muts.length; i++){
          var m = muts[i];
          if (m.type === 'attributes' && (m.attributeName === 'data-edge-dx' || m.attributeName === 'style')) { if (m.target && m.target.hasAttribute && m.target.hasAttribute('data-edge-dx')) continue; }
          queue(); return;
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    } catch (e) {}
    window.addEventListener('resize', queue);
    window.addEventListener('orientationchange', queue);
    document.addEventListener('transitionend', queue, true);
    document.addEventListener('animationend', queue, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    queue();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

/* Bottom nav: the tapped tab gives a small bounce, so switching Feed / Jobs / Workspace / Messages / Profile feels alive */
(function(){
  if (window.__navBounce) return; window.__navBounce = true;
  try {
    var st = document.createElement('style');
    st.textContent = '@keyframes navBounce{0%{transform:scale(1)}30%{transform:scale(.82)}55%{transform:scale(1.14)}75%{transform:scale(.96)}100%{transform:scale(1)}}' +
      '#bottom-nav .nav-flat-item.nav-bounce > svg,#bottom-nav .nav-flat-item.nav-bounce > span:first-child{animation:navBounce .5s cubic-bezier(.3,1.5,.5,1) both;transform-origin:50% 70%}' +
      '@media (prefers-reduced-motion:reduce){#bottom-nav .nav-flat-item.nav-bounce > *{animation:none !important}}';
    document.head.appendChild(st);
  } catch (e) {}
  window.__navBounceTab = function(tab){
    var id = 'nav-' + tab;
    setTimeout(function(){
      var el = document.getElementById(id); if (!el) return;
      el.classList.remove('nav-bounce'); void el.offsetWidth; el.classList.add('nav-bounce');
      setTimeout(function(){ var x = document.getElementById(id); if (x) x.classList.remove('nav-bounce'); }, 600);
    }, 20);
  };
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('#bottom-nav .nav-flat-item') : null;
    if (!b || !b.id) return;
    var id = b.id;
    // leaving the Workspace ends its reading focus mode, so the Exit focus pill never floats over other tabs
    if (id !== 'nav-2' && document.body.classList.contains('ws-focus')) { document.body.classList.remove('ws-focus'); var fx = document.getElementById('ws-focus-x'); if (fx) fx.remove(); }
    setTimeout(function(){
      var el = document.getElementById(id); if (!el) return;
      el.classList.remove('nav-bounce'); void el.offsetWidth; el.classList.add('nav-bounce');
      setTimeout(function(){ var x = document.getElementById(id); if (x) x.classList.remove('nav-bounce'); }, 600);
    }, 20);
  }, true);
})();

/* ---- Every pull-up sheet: drag its top edge (the little bar) down to close it, pull it up to make it full height,
   and tapping the dimmed space around it closes it. Works for sheets made anywhere in the app. ---- */
(function(){
  if (window.__sheetGestures) return; window.__sheetGestures = true;
  return; // replaced by the shared sheet pull in overlays.js (same feel as Notifications)
  var vh = function(){ return window.innerHeight || document.documentElement.clientHeight; };
  function isSheet(el){
    if (!el || el === document.body || el.nodeType !== 1) return false;
    if (el.id === 'screen' || el.id === 'app-shell' || el.id === 'bottom-nav' || el.id === 'overlay') return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
    var r = el.getBoundingClientRect();
    if (r.height < 120 || r.top < 30 || r.width < Math.min(window.innerWidth - 4, 320)) return false;
    if (Math.abs(r.bottom - vh()) > 4) return false;                       // sits on the bottom edge
    return (parseFloat(cs.borderTopLeftRadius) || 0) >= 10;                   // rounded top corners
  }
  function findSheet(t){ for (var el = t, i = 0; el && i < 14; el = el.parentElement, i++) if (isSheet(el)) return el; return null; }
  function coversScreen(el){ if (!el || el.nodeType !== 1) return false; var r = el.getBoundingClientRect(); var cs = getComputedStyle(el); return (cs.position === 'fixed' || cs.position === 'absolute') && r.width >= window.innerWidth - 4 && r.height >= vh() - 4 && r.top <= 2; }
  // Close a sheet the way its own UI would: its X, its Cancel, or its dimmed background
  function closeSheet(sheet, noBackdrop){
    var x = sheet.querySelector('[data-x], [aria-label="Close"], [aria-label="close"], [data-close]');
    if (x && x.offsetParent !== null) { x.click(); return true; }
    var prev = sheet.previousElementSibling;
    if (!noBackdrop && prev && coversScreen(prev)) { prev.click(); return true; }
    var par = sheet.parentElement;
    if (!noBackdrop && par && par !== document.body && coversScreen(par)) {
      var ev = new MouseEvent('click', { bubbles: true, cancelable: true }); par.dispatchEvent(ev); return true;
    }
    var btns = sheet.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) { var tx = (btns[i].textContent || '').trim().toLowerCase(); if (tx === 'cancel' || tx === 'close' || tx === 'not now' || tx === 'no') { btns[i].click(); return true; } }
    return false;
  }
  var st = null;
  document.addEventListener('touchstart', function(e){
    st = null;
    if (e.touches.length !== 1 || window.innerWidth >= 1100) return;
    var t = e.touches[0], sheet = findSheet(e.target);
    if (!sheet) return;
    var r = sheet.getBoundingClientRect();
    if (t.clientY - r.top > 38) return;                                      // only the top edge, where the bar is
    var tag = e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || e.target.closest('button,input,textarea,a')) return;
    st = { sheet: sheet, y: t.clientY, t: e.timeStamp, dy: 0, h: r.height, lw: sheet.classList.contains('lw-sheet'), tr: sheet.style.transition, mh: sheet.style.maxHeight, hh: sheet.style.height };
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!st) return;
    var dy = e.touches[0].clientY - st.y; st.dy = dy;
    var s = st.sheet;
    if (dy > 0) { if (!st.lw) { s.style.transition = 'none'; s.style.transform = 'translateY(' + dy + 'px)'; } }
    else {
      var h = Math.min(vh() * 0.94, st.h - dy);
      s.style.transition = 'none'; s.style.transform = ''; s.style.maxHeight = (vh() * 0.94) + 'px'; s.style.height = h + 'px';
    }
  }, { passive: true });
  document.addEventListener('touchend', function(e){
    if (!st) return;
    var s = st.sheet, dy = st.dy, fast = (e.timeStamp - st.t) < 260 && Math.abs(dy) > 30, lw = st.lw;
    st = null;
    if (dy > 0) {
      if (lw) return;                                                        // live-file sheets close themselves
      if (dy > 90 || (fast && dy > 40)) {
        s.style.transition = 'transform .2s ease'; s.style.transform = 'translateY(100%)';
        setTimeout(function(){ if (!closeSheet(s)) { s.style.transform = ''; } }, 160);
      } else { s.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; s.style.transform = ''; }
    } else if (dy < 0) {
      s.style.transition = 'height .28s cubic-bezier(.2,.8,.2,1)';
      if (-dy > 50 || fast) { s.style.height = (vh() * 0.94) + 'px'; s.classList.add('sheet-full'); }
      else { s.style.height = ''; s.style.maxHeight = ''; }
    }
  });
  // Tapping the dimmed space around an open sheet closes it, even where that space had no handler of its own
  document.addEventListener('click', function(e){
    var bd = e.target;
    if (!coversScreen(bd) || bd.id === 'screen' || bd.id === 'app-shell' || bd.id === 'overlay') return;
    var sheet = null;
    var nx = bd.nextElementSibling; if (nx && isSheet(nx)) sheet = nx;
    if (!sheet) { for (var i = 0; i < bd.children.length; i++) if (isSheet(bd.children[i])) { sheet = bd.children[i]; break; } }
    if (!sheet) return;
    setTimeout(function(){ if (sheet.isConnected && sheet.offsetParent !== null && getComputedStyle(sheet).visibility !== 'hidden') closeSheet(sheet, true); }, 30);
  });
})();

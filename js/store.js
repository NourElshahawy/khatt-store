{
const K=window.KHATT,CFG=K.config;
const FONTS=[{id:'ruqaa',en:'Ruqaa',ar:'رقعة',f:'"Aref Ruqaa"',w:700},{id:'kufi',en:'Kufi',ar:'كوفي',f:'"Reem Kufi"',w:600},{id:'naskh',en:'Naskh',ar:'نسخ',f:'Amiri',w:700},{id:'bold',en:'Bold',ar:'عريض',f:'Lalezar',w:400}];
const METALS=[{id:'silver',g:'g-silver'},{id:'gold',g:'g-gold'}];
const CHAINS=K.options.chains;
const LOGO_IMG='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDAgMTIwIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImtnIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmZmZmIi8+PHN0b3Agb2Zmc2V0PSIuNCIgc3RvcC1jb2xvcj0iI2RmZTNlNyIvPjxzdG9wIG9mZnNldD0iLjc1IiBzdG9wLWNvbG9yPSIjOGU5NTlkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZWVmMGYzIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTIwLC00IEMyMiwyMiAxOCw0MCAxMi41LDUyIiBmaWxsPSJub25lIiBzdHJva2U9InVybCgja2cpIiBzdHJva2Utd2lkdGg9IjIuNCIgc3Ryb2tlLWRhc2hhcnJheT0iNC41IDIuMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTEwMCwtNCBDOTgsMjIgMTAyLDQwIDEwNy41LDUyIiBmaWxsPSJub25lIiBzdHJva2U9InVybCgja2cpIiBzdHJva2Utd2lkdGg9IjIuNCIgc3Ryb2tlLWRhc2hhcnJheT0iNC41IDIuMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGNpcmNsZSBjeD0iMTIuNSIgY3k9IjU3IiByPSI0LjYiIGZpbGw9Im5vbmUiIHN0cm9rZT0idXJsKCNrZykiIHN0cm9rZS13aWR0aD0iMi40Ii8+PGNpcmNsZSBjeD0iMTA3LjUiIGN5PSI1NyIgcj0iNC42IiBmaWxsPSJub25lIiBzdHJva2U9InVybCgja2cpIiBzdHJva2Utd2lkdGg9IjIuNCIvPjxwYXRoIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzIDg0KSIgZD0iTTM2LjQgLTE1LjYwMDAwMDAwMDAwMDAwMVEzOC4zMDAwMDAwMDAwMDAwMDQgLTE3LjUgNDAuMzUwMDAwMDAwMDAwMDEgLTE5LjM1UTQyLjQwMDAwMDAwMDAwMDAwNiAtMjEuMjAwMDAwMDAwMDAwMDAzIDQ0LjgwMDAwMDAwMDAwMDAwNCAtMjIuNVE0NS4zMDAwMDAwMDAwMDAwMDQgLTIyLjggNDUuODUwMDAwMDAwMDAwMDEgLTIyLjlRNDYuNDAwMDAwMDAwMDAwMDA2IC0yMy4wIDQ2LjgwMDAwMDAwMDAwMDAwNCAtMjMuMFE0OC4wIC0yMy4wIDQ5LjIgLTIyLjRRNTAuNDAwMDAwMDAwMDAwMDA2IC0yMS44IDUwLjcgLTIxLjIwMDAwMDAwMDAwMDAwM1E1MS4yIC0yMC4yMDAwMDAwMDAwMDAwMDMgNTEuMiAtMjAuMjAwMDAwMDAwMDAwMDAzVi0yMC4xUTQ3LjkwMDAwMDAwMDAwMDAwNiAtMTguNSA0NC4xNTAwMDAwMDAwMDAwMDYgLTE3LjQ1MDAwMDAwMDAwMDAwM1E0MC40MDAwMDAwMDAwMDAwMDYgLTE2LjQwMDAwMDAwMDAwMDAwMiAzNi40IC0xNS42MDAwMDAwMDAwMDAwMDFaTTEuMyAtMTIuMjAwMDAwMDAwMDAwMDAxUTAuOSAtMTIuMjAwMDAwMDAwMDAwMDAxIDAuNjUgLTEyLjEwMDAwMDAwMDAwMDAwMVEwLjQgLTEyLjAgMC4yIC0xMS44US0wLjQgLTExLjQgLTAuNDUgLTEwLjNRLTAuNSAtOS4yMDAwMDAwMDAwMDAwMDEgMC4yIC04LjhRMy43IC01LjcgOC4xIC0zLjQ1UTEyLjUgLTEuMjAwMDAwMDAwMDAwMDAwMiAxNy45MDAwMDAwMDAwMDAwMDIgLTAuMVExOC4zIDAuMCAxOC43MDAwMDAwMDAwMDAwMDMgMC4wUTE5LjEgMC4wIDE5LjUgMC4wUTIzLjQwMDAwMDAwMDAwMDAwMiAwLjAgMjguMjAwMDAwMDAwMDAwMDAzIC0xLjNRMzIuOSAtMi42IDM3LjE1MDAwMDAwMDAwMDAwNiAtNC4xNVE0MS40MDAwMDAwMDAwMDAwMDYgLTUuNyA0NS4xIC03LjgwMDAwMDAwMDAwMDAwMVE0OS4wIC0xMC4wIDUyLjMgLTEzLjA1UTU1LjYgLTE2LjEgNTguNDAwMDAwMDAwMDAwMDA2IC0xOS43MDAwMDAwMDAwMDAwMDNRNTkuODAwMDAwMDAwMDAwMDA0IC0yMS42IDYxLjE1MDAwMDAwMDAwMDAwNiAtMjQuMDVRNjIuNSAtMjYuNSA2Mi41IC0yOS4yMDAwMDAwMDAwMDAwMDNRNjIuNSAtMzEuMyA2MS40MDAwMDAwMDAwMDAwMDYgLTMzLjBRNTkuMiAtMzUuODAwMDAwMDAwMDAwMDA0IDU1LjAgLTM2LjFRNTEuMCAtMzYuNCA0NS45MDAwMDAwMDAwMDAwMDYgLTMyLjVRNDEuMzAwMDAwMDAwMDAwMDA0IC0yOC4yMDAwMDAwMDAwMDAwMDMgMzYuOTAwMDAwMDAwMDAwMDA2IC0yMy41NTAwMDAwMDAwMDAwMDRRMzIuNSAtMTguOTAwMDAwMDAwMDAwMDAyIDI4LjQwMDAwMDAwMDAwMDAwMiAtMTQuMTAwMDAwMDAwMDAwMDAxUTIzLjIwMDAwMDAwMDAwMDAwMyAtMTMuMyAxNy41NSAtMTIuNzAwMDAwMDAwMDAwMDAxUTExLjkgLTEyLjEwMDAwMDAwMDAwMDAwMSA2LjAgLTEyLjEwMDAwMDAwMDAwMDAwMVE0LjgwMDAwMDAwMDAwMDAwMSAtMTIuMTAwMDAwMDAwMDAwMDAxIDMuNjUwMDAwMDAwMDAwMDAwNCAtMTIuMTAwMDAwMDAwMDAwMDAxUTIuNSAtMTIuMTAwMDAwMDAwMDAwMDAxIDEuMyAtMTIuMjAwMDAwMDAwMDAwMDAxWk0yNy44IC00Ny44MDAwMDAwMDAwMDAwMDQgMjkuOTAwMDAwMDAwMDAwMDAyIC0xNi40MDAwMDAwMDAwMDAwMDJRMzAuMCAtMTUuNSAzMC44NSAtMTUuMzUwMDAwMDAwMDAwMDAxUTMxLjcwMDAwMDAwMDAwMDAwMyAtMTUuMjAwMDAwMDAwMDAwMDAxIDMyLjEgLTE1LjlMMzkuNDAwMDAwMDAwMDAwMDA2IC0yNy41TDM3LjQgLTU4LjkwMDAwMDAwMDAwMDAwNlEzNy4zMDAwMDAwMDAwMDAwMDQgLTU5LjgwMDAwMDAwMDAwMDAwNCAzNi41IC02MC4wUTM1LjcgLTYwLjIgMzUuMiAtNTkuNDAwMDAwMDAwMDAwMDA2Wk04NS4wIC0zNS40MDAwMDAwMDAwMDAwMDYgNzguNCAtNDEuN1E3OC4wIC00Mi4xIDc3LjQ1IC00Mi4wUTc2LjkgLTQxLjkwMDAwMDAwMDAwMDAwNiA3Ni42MDAwMDAwMDAwMDAwMSAtNDEuNVE3NC43IC0zOS4wIDcyLjc1IC0zNi42UTcwLjggLTM0LjIgNjguOCAtMzEuNzAwMDAwMDAwMDAwMDAzUTY4LjIgLTMwLjkwMDAwMDAwMDAwMDAwMiA2OC45IC0zMC4yMDAwMDAwMDAwMDAwMDNMNzUuNjAwMDAwMDAwMDAwMDEgLTIzLjkwMDAwMDAwMDAwMDAwMlE3Ni4wIC0yMy41IDc2LjUgLTIzLjU1UTc3LjAgLTIzLjYgNzcuMyAtMjQuMFE3OC4zIC0yNS4yMDAwMDAwMDAwMDAwMDMgNzguNzUgLTI1Ljg1UTc5LjIgLTI2LjUwMDAwMDAwMDAwMDAwNCA3OS43IC0yNy4xUTgwLjIgLTI3LjcwMDAwMDAwMDAwMDAwMyA4MS4yIC0yOC45MDAwMDAwMDAwMDAwMDJRODIuMiAtMzAuMSA4My4yIC0zMS4zUTg0LjIgLTMyLjUgODUuMiAtMzMuODAwMDAwMDAwMDAwMDA0UTg1LjcgLTM0LjcgODUuMCAtMzUuNDAwMDAwMDAwMDAwMDA2Wk0yOS42IC0xMC4xMDAwMDAwMDAwMDAwMDFRMjguOSAtMTAuMTAwMDAwMDAwMDAwMDAxIDI4LjUgLTkuNzAwMDAwMDAwMDAwMDAzUTI1LjggLTUuODAwMDAwMDAwMDAwMDAxIDIzLjM1IC0xLjQ1MDAwMDAwMDAwMDAwMVEyMC45IDIuODk5OTk5OTk5OTk5OTk4NiAxOS4zIDguMFExOS4wIDkuMiAxOC42NSAxMS4xUTE4LjMgMTMuMCAxOC4zIDE0LjVRMTguMyAxNi42IDE4LjcgMTguMVExOS43IDIzLjMgMjYuNzk5OTk5OTk5OTk5OTk3IDI0LjJRMjguNiAyNC41IDMxLjIgMjQuNVEzMi4zIDI0LjUgMzMuNTk5OTk5OTk5OTk5OTk0IDI0LjM1UTM0LjkgMjQuMiAzNi4yIDI0LjFRNDEuMCAyMy42IDQ1LjY1IDIyLjU1UTUwLjMgMjEuNSA1NC41OTk5OTk5OTk5OTk5OTQgMjAuN1YyMC45UTU0LjQwMDAwMDAwMDAwMDAwNiAyMS4xIDU0LjMwMDAwMDAwMDAwMDAwNCAyMS43NVE1NC4yIDIyLjQgNTQuMiAyMi43UTU0LjIgMjQuNSA1Ni4yIDI0LjVINTYuNTk5OTk5OTk5OTk5OTk0UTU4LjYwMDAwMDAwMDAwMDAxIDIzLjcgNTkuMTAwMDAwMDAwMDAwMDEgMjEuNEw1OS4zIDIwLjRRNTkuNDAwMDAwMDAwMDAwMDA2IDIwLjIgNTkuNDUgMTkuOTVRNTkuNSAxOS43IDU5LjYwMDAwMDAwMDAwMDAxIDE5LjVRNjYuNjAwMDAwMDAwMDAwMDEgMTcuOCA3My40NSAxNi4xNVE4MC4zIDE0LjUgODcuMCAxMi4zOTk5OTk5OTk5OTk5OTlRODcuNCAxMi4yIDg3LjYwMDAwMDAwMDAwMDAxIDExLjc5OTk5OTk5OTk5OTk5OUw5My44MDAwMDAwMDAwMDAwMSAtMS41UTk0LjIgLTIuMzAwMDAwMDAwMDAwMDAwNyA5My42IC0yLjkwMDAwMDAwMDAwMDAwMDRROTMuMCAtMy41IDkyLjIgLTMuMTAwMDAwMDAwMDAwMDAxNFE5MS4yIC0yLjYwMDAwMDAwMDAwMDAwMTQgOTAuMiAtMi42MDAwMDAwMDAwMDAwMDE0UTg5LjEwMDAwMDAwMDAwMDAxIC0yLjYwMDAwMDAwMDAwMDAwMTQgODguMzAwMDAwMDAwMDAwMDEgLTMuNDAwMDAwMDAwMDAwMDAyUTg3LjMwMDAwMDAwMDAwMDAxIC03LjEwMDAwMDAwMDAwMDAwMSA4NS41IC0xMC4yMDAwMDAwMDAwMDAwMDNRODMuNyAtMTMuMzAwMDAwMDAwMDAwMDA0IDgwLjUgLTE0LjkwMDAwMDAwMDAwMDAwNlE3OC43IC0xNS44MDAwMDAwMDAwMDAwMDQgNzcuMCAtMTUuODAwMDAwMDAwMDAwMDA0UTc1LjcgLTE1LjgwMDAwMDAwMDAwMDAwNCA3NC42NSAtMTUuNDUwMDAwMDAwMDAwMDAzUTczLjYwMDAwMDAwMDAwMDAxIC0xNS4xMDAwMDAwMDAwMDAwMDEgNzIuOCAtMTQuNVE2OC4yIC0xMS4yMDAwMDAwMDAwMDAwMDMgNjUuMiAtNS41MDAwMDAwMDAwMDAwMDJRNjIuMiAwLjE5OTk5OTk5OTk5OTk5OTMgNjAuMCA2LjBRNTcuMiA2LjM5OTk5OTk5OTk5OTk5OSA0Ny4xIDguMzk5OTk5OTk5OTk5OTk5UTQ0LjkwMDAwMDAwMDAwMDAwNiA4Ljc5OTk5OTk5OTk5OTk5OSA0Mi4yNSA5LjJRMzkuNiA5LjYgMzcuMCA5LjZRMzMuNiA5LjYgMzEuMjAwMDAwMDAwMDAwMDAzIDguN1EyOC44IDcuODAwMDAwMDAwMDAwMDAxIDI3LjcgNS41OTk5OTk5OTk5OTk5OThRMjcuMjk5OTk5OTk5OTk5OTk3IDQuODk5OTk5OTk5OTk5OTk5IDI3LjI5OTk5OTk5OTk5OTk5NyAzLjVRMjcuMjk5OTk5OTk5OTk5OTk3IC0wLjQwMDAwMDAwMDAwMDAwMjEzIDMxLjIgLTguMFEzMS4zIC04LjIwMDAwMDAwMDAwMDAwMyAzMS4yNSAtOC4zUTMxLjIgLTguMzk5OTk5OTk5OTk5OTk5IDMxLjIgLTguNjAwMDAwMDAwMDAwMDAxUTMxLjIgLTEwLjEwMDAwMDAwMDAwMDAwMSAyOS42IC0xMC4xMDAwMDAwMDAwMDAwMDFaTTY5LjAgLTEuMjAwMDAwMDAwMDAwMDAyOFE2OS45IC0yLjEwMDAwMDAwMDAwMDAwMTQgNzAuOSAtMi4xMDAwMDAwMDAwMDAwMDE0UTcxLjkgLTIuMTAwMDAwMDAwMDAwMDAxNCA3My4wIC0xLjMwMDAwMDAwMDAwMDAwMDdRNzQuOCAwLjM5OTk5OTk5OTk5OTk5ODYgNzYuMTAwMDAwMDAwMDAwMDEgMi44OTk5OTk5OTk5OTk5OTg2TDY1LjAgNS4wOTk5OTk5OTk5OTk5OThRNjUuOCAzLjE5OTk5OTk5OTk5OTk5OTMgNjYuNyAxLjY0OTk5OTk5OTk5OTk5ODZRNjcuNjAwMDAwMDAwMDAwMDEgMC4wOTk5OTk5OTk5OTk5OTc4NyA2OS4wIC0xLjIwMDAwMDAwMDAwMDAwMjhaIiBmaWxsPSJ1cmwoI2tnKSIvPjxwYXRoIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzMiA3Nikgc2NhbGUoLjQ0KSIgZD0iTTYuOTgyNDIxODc1IC0wLjE5NTMxMjVRNy4yNzUzOTA2MjUgLTEuMjIwNzAzMTI1IDcuNTQzOTQ1MzEyNSAtMi43MzQzNzVRNy44MTI1IC00LjI0ODA0Njg3NSA4LjAwNzgxMjUgLTYuNDk0MTQwNjI1UTguMjAzMTI1IC04Ljc0MDIzNDM3NSA4LjMwMDc4MTI1IC0xMS44NDA4MjAzMTI1UTguMzk4NDM3NSAtMTQuOTQxNDA2MjUgOC4zOTg0Mzc1IC0xOS4wOTE3OTY4NzVWLTUwLjg3ODkwNjI1UTguMzk4NDM3NSAtNTUuMDI5Mjk2ODc1IDguMzAwNzgxMjUgLTU4LjEyOTg4MjgxMjVROC4yMDMxMjUgLTYxLjIzMDQ2ODc1IDguMDA3ODEyNSAtNjMuNTAwOTc2NTYyNVE3LjgxMjUgLTY1Ljc3MTQ4NDM3NSA3LjU0Mzk0NTMxMjUgLTY3LjI4NTE1NjI1UTcuMjc1MzkwNjI1IC02OC43OTg4MjgxMjUgNi45ODI0MjE4NzUgLTY5LjgyNDIxODc1Vi03MC4wMTk1MzEyNUgxOC43MDExNzE4NzVWLTY5LjgyNDIxODc1UTE4LjQwODIwMzEyNSAtNjguNzk4ODI4MTI1IDE4LjEzOTY0ODQzNzUgLTY3LjI4NTE1NjI1UTE3Ljg3MTA5Mzc1IC02NS43NzE0ODQzNzUgMTcuNzAwMTk1MzEyNSAtNjMuNTAwOTc2NTYyNVExNy41MjkyOTY4NzUgLTYxLjIzMDQ2ODc1IDE3LjQwNzIyNjU2MjUgLTU4LjEyOTg4MjgxMjVRMTcuMjg1MTU2MjUgLTU1LjAyOTI5Njg3NSAxNy4yODUxNTYyNSAtNTAuODc4OTA2MjVWLTM5Ljk5MDIzNDM3NUw0NS44MDA3ODEyNSAtNjMuMjgxMjVRNTAuNTg1OTM3NSAtNjcuMTg3NSA1MC41ODU5Mzc1IC03MC4wMTk1MzEyNUg2NC4zMDY2NDA2MjVWLTY5LjgyNDIxODc1UTYxLjQyNTc4MTI1IC02OS4xNDA2MjUgNTguNDcxNjc5Njg3NSAtNjcuMjExOTE0MDYyNVE1NS41MTc1NzgxMjUgLTY1LjI4MzIwMzEyNSA1Mi4xOTcyNjU2MjUgLTYyLjVMMjcuMDAxOTUzMTI1IC00MS40MDYyNUw1Ny4zMjQyMTg3NSAtOC4xMDU0Njg3NVE1OS4yMjg1MTU2MjUgLTYuMTUyMzQzNzUgNjAuNTcxMjg5MDYyNSAtNC44NTgzOTg0Mzc1UTYxLjkxNDA2MjUgLTMuNTY0NDUzMTI1IDYyLjkzOTQ1MzEyNSAtMi43MDk5NjA5Mzc1UTYzLjk2NDg0Mzc1IC0xLjg1NTQ2ODc1IDY0LjgxOTMzNTkzNzUgLTEuMjkzOTQ1MzEyNVE2NS42NzM4MjgxMjUgLTAuNzMyNDIxODc1IDY2LjYwMTU2MjUgLTAuMTk1MzEyNVYwLjBINTIuMjk0OTIxODc1UTUyLjA5OTYwOTM3NSAtMC40Mzk0NTMxMjUgNTEuNjM1NzQyMTg3NSAtMS4xMjMwNDY4NzVRNTEuMTcxODc1IC0xLjgwNjY0MDYyNSA1MC41NjE1MjM0Mzc1IC0yLjUzOTA2MjVRNDkuOTUxMTcxODc1IC0zLjI3MTQ4NDM3NSA0OS4yNDMxNjQwNjI1IC00LjA1MjczNDM3NVE0OC41MzUxNTYyNSAtNC44MzM5ODQzNzUgNDcuOTAwMzkwNjI1IC01LjUxNzU3ODEyNUwxNy4yODUxNTYyNSAtMzkuMTExMzI4MTI1Vi0xOS4wOTE3OTY4NzVRMTcuMjg1MTU2MjUgLTE0Ljk0MTQwNjI1IDE3LjQwNzIyNjU2MjUgLTExLjg0MDgyMDMxMjVRMTcuNTI5Mjk2ODc1IC04Ljc0MDIzNDM3NSAxNy43MDAxOTUzMTI1IC02LjQ5NDE0MDYyNVExNy44NzEwOTM3NSAtNC4yNDgwNDY4NzUgMTguMTM5NjQ4NDM3NSAtMi43MzQzNzVRMTguNDA4MjAzMTI1IC0xLjIyMDcwMzEyNSAxOC43MDExNzE4NzUgLTAuMTk1MzEyNVYwLjBINi45ODI0MjE4NzVaTTEyOC44MDg1OTM3NSAtMzMuNDk2MDkzNzVRMTI2Ljg1NTQ2ODc1IC0zMy41NDQ5MjE4NzUgMTIzLjkyNTc4MTI1IC0zMy41NjkzMzU5Mzc1UTEyMC45OTYwOTM3NSAtMzMuNTkzNzUgMTE3LjU1MzcxMDkzNzUgLTMzLjY0MjU3ODEyNVExMTQuMTExMzI4MTI1IC0zMy42OTE0MDYyNSAxMTAuMzc1OTc2NTYyNSAtMzMuNzE1ODIwMzEyNVExMDYuNjQwNjI1IC0zMy43NDAyMzQzNzUgMTAzLjA3NjE3MTg3NSAtMzMuNzY0NjQ4NDM3NVE5OS41MTE3MTg3NSAtMzMuNzg5MDYyNSA5Ni4yODkwNjI1IC0zMy43NDAyMzQzNzVROTMuMDY2NDA2MjUgLTMzLjY5MTQwNjI1IDkwLjY3MzgyODEyNSAtMzMuNTkzNzVWLTE5LjA5MTc5Njg3NVE5MC42NzM4MjgxMjUgLTE0Ljk0MTQwNjI1IDkwLjc5NTg5ODQzNzUgLTExLjg0MDgyMDMxMjVROTAuOTE3OTY4NzUgLTguNzQwMjM0Mzc1IDkxLjA4ODg2NzE4NzUgLTYuNDk0MTQwNjI1UTkxLjI1OTc2NTYyNSAtNC4yNDgwNDY4NzUgOTEuNTI4MzIwMzEyNSAtMi43MzQzNzVROTEuNzk2ODc1IC0xLjIyMDcwMzEyNSA5Mi4wODk4NDM3NSAtMC4xOTUzMTI1VjAuMEg4MC4zNzEwOTM3NVYtMC4xOTUzMTI1UTgwLjY2NDA2MjUgLTEuMjIwNzAzMTI1IDgwLjkzMjYxNzE4NzUgLTIuNzM0Mzc1UTgxLjIwMTE3MTg3NSAtNC4yNDgwNDY4NzUgODEuMzk2NDg0Mzc1IC02LjQ5NDE0MDYyNVE4MS41OTE3OTY4NzUgLTguNzQwMjM0Mzc1IDgxLjY4OTQ1MzEyNSAtMTEuODQwODIwMzEyNVE4MS43ODcxMDkzNzUgLTE0Ljk0MTQwNjI1IDgxLjc4NzEwOTM3NSAtMTkuMDkxNzk2ODc1Vi01MC44Nzg5MDYyNVE4MS43ODcxMDkzNzUgLTU1LjAyOTI5Njg3NSA4MS42ODk0NTMxMjUgLTU4LjEyOTg4MjgxMjVRODEuNTkxNzk2ODc1IC02MS4yMzA0Njg3NSA4MS4zOTY0ODQzNzUgLTYzLjUwMDk3NjU2MjVRODEuMjAxMTcxODc1IC02NS43NzE0ODQzNzUgODAuOTMyNjE3MTg3NSAtNjcuMjg1MTU2MjVRODAuNjY0MDYyNSAtNjguNzk4ODI4MTI1IDgwLjM3MTA5Mzc1IC02OS44MjQyMTg3NVYtNzAuMDE5NTMxMjVIOTIuMDg5ODQzNzVWLTY5LjgyNDIxODc1UTkxLjc5Njg3NSAtNjguNzk4ODI4MTI1IDkxLjUyODMyMDMxMjUgLTY3LjI4NTE1NjI1UTkxLjI1OTc2NTYyNSAtNjUuNzcxNDg0Mzc1IDkxLjA4ODg2NzE4NzUgLTYzLjUwMDk3NjU2MjVROTAuOTE3OTY4NzUgLTYxLjIzMDQ2ODc1IDkwLjc5NTg5ODQzNzUgLTU4LjEyOTg4MjgxMjVROTAuNjczODI4MTI1IC01NS4wMjkyOTY4NzUgOTAuNjczODI4MTI1IC01MC44Nzg5MDYyNVYtMzguMzc4OTA2MjVROTMuMjEyODkwNjI1IC0zOC4yODEyNSA5Ni40MzU1NDY4NzUgLTM4LjI1NjgzNTkzNzVROTkuNjU4MjAzMTI1IC0zOC4yMzI0MjE4NzUgMTAzLjE3MzgyODEyNSAtMzguMjU2ODM1OTM3NVExMDYuNjg5NDUzMTI1IC0zOC4yODEyNSAxMTAuMzI3MTQ4NDM3NSAtMzguMzMwMDc4MTI1UTExMy45NjQ4NDM3NSAtMzguMzc4OTA2MjUgMTE3LjM1ODM5ODQzNzUgLTM4LjQ1MjE0ODQzNzVRMTIwLjc1MTk1MzEyNSAtMzguNTI1MzkwNjI1IDEyMy43MDYwNTQ2ODc1IC0zOC42MjMwNDY4NzVRMTI2LjY2MDE1NjI1IC0zOC43MjA3MDMxMjUgMTI4LjgwODU5Mzc1IC0zOC44MTgzNTkzNzVWLTUwLjg3ODkwNjI1UTEyOC44MDg1OTM3NSAtNTUuMDI5Mjk2ODc1IDEyOC42ODY1MjM0Mzc1IC01OC4xMjk4ODI4MTI1UTEyOC41NjQ0NTMxMjUgLTYxLjIzMDQ2ODc1IDEyOC4zOTM1NTQ2ODc1IC02My41MDA5NzY1NjI1UTEyOC4yMjI2NTYyNSAtNjUuNzcxNDg0Mzc1IDEyNy45NTQxMDE1NjI1IC02Ny4yODUxNTYyNVExMjcuNjg1NTQ2ODc1IC02OC43OTg4MjgxMjUgMTI3LjM5MjU3ODEyNSAtNjkuODI0MjE4NzVWLTcwLjAxOTUzMTI1SDEzOS4xMTEzMjgxMjVWLTY5LjgyNDIxODc1UTEzOC44MTgzNTkzNzUgLTY4Ljc5ODgyODEyNSAxMzguNTQ5ODA0Njg3NSAtNjcuMjg1MTU2MjVRMTM4LjI4MTI1IC02NS43NzE0ODQzNzUgMTM4LjA4NTkzNzUgLTYzLjUwMDk3NjU2MjVRMTM3Ljg5MDYyNSAtNjEuMjMwNDY4NzUgMTM3Ljc5Mjk2ODc1IC01OC4xMjk4ODI4MTI1UTEzNy42OTUzMTI1IC01NS4wMjkyOTY4NzUgMTM3LjY5NTMxMjUgLTUwLjg3ODkwNjI1Vi0xOS4wOTE3OTY4NzVRMTM3LjY5NTMxMjUgLTE0Ljk0MTQwNjI1IDEzNy43OTI5Njg3NSAtMTEuODQwODIwMzEyNVExMzcuODkwNjI1IC04Ljc0MDIzNDM3NSAxMzguMDg1OTM3NSAtNi40OTQxNDA2MjVRMTM4LjI4MTI1IC00LjI0ODA0Njg3NSAxMzguNTQ5ODA0Njg3NSAtMi43MzQzNzVRMTM4LjgxODM1OTM3NSAtMS4yMjA3MDMxMjUgMTM5LjExMTMyODEyNSAtMC4xOTUzMTI1VjAuMEgxMjcuMzkyNTc4MTI1Vi0wLjE5NTMxMjVRMTI3LjY4NTU0Njg3NSAtMS4yMjA3MDMxMjUgMTI3Ljk1NDEwMTU2MjUgLTIuNzM0Mzc1UTEyOC4yMjI2NTYyNSAtNC4yNDgwNDY4NzUgMTI4LjM5MzU1NDY4NzUgLTYuNDk0MTQwNjI1UTEyOC41NjQ0NTMxMjUgLTguNzQwMjM0Mzc1IDEyOC42ODY1MjM0Mzc1IC0xMS44NDA4MjAzMTI1UTEyOC44MDg1OTM3NSAtMTQuOTQxNDA2MjUgMTI4LjgwODU5Mzc1IC0xOS4wOTE3OTY4NzVaTTIxMC4zMDI3MzQzNzUgMC4wVi0wLjE5NTMxMjVRMjEwLjQwMDM5MDYyNSAtMC40Mzk0NTMxMjUgMjEwLjQ0OTIxODc1IC0wLjkyNzczNDM3NVEyMTAuNDk4MDQ2ODc1IC0xLjQxNjAxNTYyNSAyMTAuNDk4MDQ2ODc1IC0xLjgwNjY0MDYyNVEyMTAuNDk4MDQ2ODc1IC0zLjMyMDMxMjUgMjEwLjA4MzAwNzgxMjUgLTUuMTUxMzY3MTg3NVEyMDkuNjY3OTY4NzUgLTYuOTgyNDIxODc1IDIwOC40OTYwOTM3NSAtOS43MTY3OTY4NzVMMjAyLjU4Nzg5MDYyNSAtMjIuOTk4MDQ2ODc1UTE5OS44NTM1MTU2MjUgLTIzLjA5NTcwMzEyNSAxOTUuMzEyNSAtMjMuMDk1NzAzMTI1UTE5MC43NzE0ODQzNzUgLTIzLjA5NTcwMzEyNSAxODUuNDk4MDQ2ODc1IC0yMy4wOTU3MDMxMjVRMTgxLjY0MDYyNSAtMjMuMDk1NzAzMTI1IDE3OC4wNTE3NTc4MTI1IC0yMy4wOTU3MDMxMjVRMTc0LjQ2Mjg5MDYyNSAtMjMuMDk1NzAzMTI1IDE3MS41ODIwMzEyNSAtMjIuOTk4MDQ2ODc1TDE2NS45NjY3OTY4NzUgLTEwLjEwNzQyMTg3NVExNjUuMjM0Mzc1IC04LjMwMDc4MTI1IDE2NC40MDQyOTY4NzUgLTYuMTUyMzQzNzVRMTYzLjU3NDIxODc1IC00LjAwMzkwNjI1IDE2My41NzQyMTg3NSAtMS44MDY2NDA2MjVRMTYzLjU3NDIxODc1IC0xLjE3MTg3NSAxNjMuNjcxODc1IC0wLjc1NjgzNTkzNzVRMTYzLjc2OTUzMTI1IC0wLjM0MTc5Njg3NSAxNjMuODY3MTg3NSAtMC4xOTUzMTI1VjAuMEgxNTMuOTA2MjVWLTAuMTk1MzEyNVExNTQuNzg1MTU2MjUgLTEuMTIzMDQ2ODc1IDE1Ni4xMDM1MTU2MjUgLTMuNDkxMjEwOTM3NVExNTcuNDIxODc1IC01Ljg1OTM3NSAxNTguOTg0Mzc1IC05LjQyMzgyODEyNUwxODYuOTYyODkwNjI1IC03MS40ODQzNzVIMTkwLjg2OTE0MDYyNUwyMTcuMzgyODEyNSAtMTEuODE2NDA2MjVRMjE4LjMxMDU0Njg3NSAtOS43MTY3OTY4NzUgMjE5LjMxMTUyMzQzNzUgLTcuNzM5MjU3ODEyNVEyMjAuMzEyNSAtNS43NjE3MTg3NSAyMjEuMTkxNDA2MjUgLTQuMTk5MjE4NzVRMjIyLjA3MDMxMjUgLTIuNjM2NzE4NzUgMjIyLjc1MzkwNjI1IC0xLjU2MjVRMjIzLjQzNzUgLTAuNDg4MjgxMjUgMjIzLjY4MTY0MDYyNSAtMC4xOTUzMTI1VjAuMFpNMTc4LjY2MjEwOTM3NSAtMjcuMjk0OTIxODc1UTE4MS40OTQxNDA2MjUgLTI3LjI5NDkyMTg3NSAxODQuNDcyNjU2MjUgLTI3LjMxOTMzNTkzNzVRMTg3LjQ1MTE3MTg3NSAtMjcuMzQzNzUgMTkwLjMwNzYxNzE4NzUgLTI3LjM2ODE2NDA2MjVRMTkzLjE2NDA2MjUgLTI3LjM5MjU3ODEyNSAxOTUuODAwNzgxMjUgLTI3LjQxNjk5MjE4NzVRMTk4LjQzNzUgLTI3LjQ0MTQwNjI1IDIwMC41ODU5Mzc1IC0yNy40OTAyMzQzNzVMMTg2Ljg2NTIzNDM3NSAtNTguNDk2MDkzNzVMMTczLjM4ODY3MTg3NSAtMjcuMjk0OTIxODc1Wk0yNTEuOTA0Mjk2ODc1IC02NS43MjI2NTYyNVEyNDYuMTQyNTc4MTI1IC02NS43MjI2NTYyNSAyNDEuNTAzOTA2MjUgLTY1LjIwOTk2MDkzNzVRMjM2Ljg2NTIzNDM3NSAtNjQuNjk3MjY1NjI1IDIzMy40OTYwOTM3NSAtNjQuMTExMzI4MTI1UTIyOS41ODk4NDM3NSAtNjMuMzc4OTA2MjUgMjI2LjUxMzY3MTg3NSAtNjIuNUwyMjcuOTI5Njg3NSAtNzAuNDEwMTU2MjVRMjI4LjUxNTYyNSAtNzAuMzYxMzI4MTI1IDIyOS42ODc1IC03MC4zMTI1UTIzMC44NTkzNzUgLTcwLjI2MzY3MTg3NSAyMzIuMjk5ODA0Njg3NSAtNzAuMjE0ODQzNzVRMjMzLjc0MDIzNDM3NSAtNzAuMTY2MDE1NjI1IDIzNS4zMjcxNDg0Mzc1IC03MC4xNDE2MDE1NjI1UTIzNi45MTQwNjI1IC03MC4xMTcxODc1IDIzOC4zMzAwNzgxMjUgLTcwLjA5Mjc3MzQzNzVRMjM5Ljc0NjA5Mzc1IC03MC4wNjgzNTkzNzUgMjQwLjg0NDcyNjU2MjUgLTcwLjA0Mzk0NTMxMjVRMjQxLjk0MzM1OTM3NSAtNzAuMDE5NTMxMjUgMjQyLjQzMTY0MDYyNSAtNzAuMDE5NTMxMjVIMjcwLjMxMjVRMjcwLjgwMDc4MTI1IC03MC4wMTk1MzEyNSAyNzEuODk5NDE0MDYyNSAtNzAuMDQzOTQ1MzEyNVEyNzIuOTk4MDQ2ODc1IC03MC4wNjgzNTkzNzUgMjc0LjQxNDA2MjUgLTcwLjA5Mjc3MzQzNzVRMjc1LjgzMDA3ODEyNSAtNzAuMTE3MTg3NSAyNzcuNDE2OTkyMTg3NSAtNzAuMTQxNjAxNTYyNVEyNzkuMDAzOTA2MjUgLTcwLjE2NjAxNTYyNSAyODAuNDQ0MzM1OTM3NSAtNzAuMjE0ODQzNzVRMjgxLjg4NDc2NTYyNSAtNzAuMjYzNjcxODc1IDI4My4wNTY2NDA2MjUgLTcwLjMxMjVRMjg0LjIyODUxNTYyNSAtNzAuMzYxMzI4MTI1IDI4NC44MTQ0NTMxMjUgLTcwLjQxMDE1NjI1TDI4Ni4yMzA0Njg3NSAtNjIuNVEyODMuMTA1NDY4NzUgLTYzLjM3ODkwNjI1IDI3OS4xOTkyMTg3NSAtNjQuMTExMzI4MTI1UTI3NS44MzAwNzgxMjUgLTY0LjY5NzI2NTYyNSAyNzEuMTkxNDA2MjUgLTY1LjIwOTk2MDkzNzVRMjY2LjU1MjczNDM3NSAtNjUuNzIyNjU2MjUgMjYwLjc5MTAxNTYyNSAtNjUuNzIyNjU2MjVWLTE5LjA5MTc5Njg3NVEyNjAuNzkxMDE1NjI1IC0xNC45NDE0MDYyNSAyNjAuOTEzMDg1OTM3NSAtMTEuODQwODIwMzEyNVEyNjEuMDM1MTU2MjUgLTguNzQwMjM0Mzc1IDI2MS4yMDYwNTQ2ODc1IC02LjQ5NDE0MDYyNVEyNjEuMzc2OTUzMTI1IC00LjI0ODA0Njg3NSAyNjEuNjQ1NTA3ODEyNSAtMi43MzQzNzVRMjYxLjkxNDA2MjUgLTEuMjIwNzAzMTI1IDI2Mi4yMDcwMzEyNSAtMC4xOTUzMTI1VjAuMEgyNTAuNTM3MTA5Mzc1Vi0wLjE5NTMxMjVRMjUwLjgzMDA3ODEyNSAtMS4yMjA3MDMxMjUgMjUxLjA3NDIxODc1IC0yLjczNDM3NVEyNTEuMzE4MzU5Mzc1IC00LjI0ODA0Njg3NSAyNTEuNTEzNjcxODc1IC02LjQ5NDE0MDYyNVEyNTEuNzA4OTg0Mzc1IC04Ljc0MDIzNDM3NSAyNTEuODA2NjQwNjI1IC0xMS44NDA4MjAzMTI1UTI1MS45MDQyOTY4NzUgLTE0Ljk0MTQwNjI1IDI1MS45MDQyOTY4NzUgLTE5LjA5MTc5Njg3NVpNMzIwLjQxMDE1NjI1IC02NS43MjI2NTYyNVEzMTQuNjQ4NDM3NSAtNjUuNzIyNjU2MjUgMzEwLjAwOTc2NTYyNSAtNjUuMjA5OTYwOTM3NVEzMDUuMzcxMDkzNzUgLTY0LjY5NzI2NTYyNSAzMDIuMDAxOTUzMTI1IC02NC4xMTEzMjgxMjVRMjk4LjA5NTcwMzEyNSAtNjMuMzc4OTA2MjUgMjk1LjAxOTUzMTI1IC02Mi41TDI5Ni40MzU1NDY4NzUgLTcwLjQxMDE1NjI1UTI5Ny4wMjE0ODQzNzUgLTcwLjM2MTMyODEyNSAyOTguMTkzMzU5Mzc1IC03MC4zMTI1UTI5OS4zNjUyMzQzNzUgLTcwLjI2MzY3MTg3NSAzMDAuODA1NjY0MDYyNSAtNzAuMjE0ODQzNzVRMzAyLjI0NjA5Mzc1IC03MC4xNjYwMTU2MjUgMzAzLjgzMzAwNzgxMjUgLTcwLjE0MTYwMTU2MjVRMzA1LjQxOTkyMTg3NSAtNzAuMTE3MTg3NSAzMDYuODM1OTM3NSAtNzAuMDkyNzczNDM3NVEzMDguMjUxOTUzMTI1IC03MC4wNjgzNTkzNzUgMzA5LjM1MDU4NTkzNzUgLTcwLjA0Mzk0NTMxMjVRMzEwLjQ0OTIxODc1IC03MC4wMTk1MzEyNSAzMTAuOTM3NSAtNzAuMDE5NTMxMjVIMzM4LjgxODM1OTM3NVEzMzkuMzA2NjQwNjI1IC03MC4wMTk1MzEyNSAzNDAuNDA1MjczNDM3NSAtNzAuMDQzOTQ1MzEyNVEzNDEuNTAzOTA2MjUgLTcwLjA2ODM1OTM3NSAzNDIuOTE5OTIxODc1IC03MC4wOTI3NzM0Mzc1UTM0NC4zMzU5Mzc1IC03MC4xMTcxODc1IDM0NS45MjI4NTE1NjI1IC03MC4xNDE2MDE1NjI1UTM0Ny41MDk3NjU2MjUgLTcwLjE2NjAxNTYyNSAzNDguOTUwMTk1MzEyNSAtNzAuMjE0ODQzNzVRMzUwLjM5MDYyNSAtNzAuMjYzNjcxODc1IDM1MS41NjI1IC03MC4zMTI1UTM1Mi43MzQzNzUgLTcwLjM2MTMyODEyNSAzNTMuMzIwMzEyNSAtNzAuNDEwMTU2MjVMMzU0LjczNjMyODEyNSAtNjIuNVEzNTEuNjExMzI4MTI1IC02My4zNzg5MDYyNSAzNDcuNzA1MDc4MTI1IC02NC4xMTEzMjgxMjVRMzQ0LjMzNTkzNzUgLTY0LjY5NzI2NTYyNSAzMzkuNjk3MjY1NjI1IC02NS4yMDk5NjA5Mzc1UTMzNS4wNTg1OTM3NSAtNjUuNzIyNjU2MjUgMzI5LjI5Njg3NSAtNjUuNzIyNjU2MjVWLTE5LjA5MTc5Njg3NVEzMjkuMjk2ODc1IC0xNC45NDE0MDYyNSAzMjkuNDE4OTQ1MzEyNSAtMTEuODQwODIwMzEyNVEzMjkuNTQxMDE1NjI1IC04Ljc0MDIzNDM3NSAzMjkuNzExOTE0MDYyNSAtNi40OTQxNDA2MjVRMzI5Ljg4MjgxMjUgLTQuMjQ4MDQ2ODc1IDMzMC4xNTEzNjcxODc1IC0yLjczNDM3NVEzMzAuNDE5OTIxODc1IC0xLjIyMDcwMzEyNSAzMzAuNzEyODkwNjI1IC0wLjE5NTMxMjVWMC4wSDMxOS4wNDI5Njg3NVYtMC4xOTUzMTI1UTMxOS4zMzU5Mzc1IC0xLjIyMDcwMzEyNSAzMTkuNTgwMDc4MTI1IC0yLjczNDM3NVEzMTkuODI0MjE4NzUgLTQuMjQ4MDQ2ODc1IDMyMC4wMTk1MzEyNSAtNi40OTQxNDA2MjVRMzIwLjIxNDg0Mzc1IC04Ljc0MDIzNDM3NSAzMjAuMzEyNSAtMTEuODQwODIwMzEyNVEzMjAuNDEwMTU2MjUgLTE0Ljk0MTQwNjI1IDMyMC40MTAxNTYyNSAtMTkuMDkxNzk2ODc1WiIgZmlsbD0iI2ZlZDdiOCIvPjwvc3ZnPg==';

const $=id=>document.getElementById(id);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const qs=new URLSearchParams(location.search);
const T=JSON.parse(JSON.stringify(K.t)),S=JSON.parse(JSON.stringify(K.settings));
const codes=K.langs.map(l=>l.c);
const pathLang=location.pathname.replace(/^\/|\.html$/g,'');
const pick=()=>{if(codes.includes(pathLang)&&pathLang!=='index')return pathLang;const q=qs.get('lang')||ls.get('khatt_lang');if(codes.includes(q))return q;for(const n of navigator.languages||[navigator.language||'en']){const c=n.slice(0,2).toLowerCase();if(codes.includes(c))return c}return'en'};
const st={name:'نور',font:'ruqaa',metal:'silver',chain:'45',lang:pick()};
if(qs.get('ref'))ls.set('khatt_ref',qs.get('ref').slice(0,12));
let sb=null,live=false,reserved=null;

function mergeContent(over){if(!over)return;for(const l in over)T[l]=Object.assign({},T[l]||{},over[l])}
function mergeSettings(o){if(!o)return;Object.assign(S,o,{prices:Object.assign({},S.prices,o.prices||{}),shipping:Object.assign({},S.shipping,o.shipping||{})})}
if(!CFG.SUPABASE_URL){try{const d=JSON.parse(ls.get('khatt_demo')||'null');if(d){mergeContent(d.t);mergeSettings(d.settings)}}catch(e){}}

const money=v=>S.currency+Number(v);
const onMetals=()=>{const on=METALS.filter(m=>(S.metals||['silver']).includes(m.id));return on.length?on:[METALS[0]]};
const payLink=(u,a)=>/paypal\.me\/[^/?#]+\/?$/i.test(u)?u.replace(/\/?$/,'/'+a+(S.currency==='$'?'USD':'')):u;
const depOf=t=>Math.ceil(t*(Number(S.depositPct)||50)/100);
const curTotal=()=>{const c=($('fc')||{}).value;return Number(S.prices[st.metal]||0)+(c?shipFor(c):0)};
const tr=(k,v={})=>String((T[st.lang]&&T[st.lang][k])||T.en[k]||'').replace(/\{(\w+)\}/g,(m,x)=>v[x]??(x==='dep'?money(depOf(curTotal())):x==='price'?money(Number(S.prices[st.metal]||0)):x==='pct'?String(Number(S.depositPct)||50):m));
// Puts a text with a percent in el, the percent ("50%", "%50", "50٪") in a <bdi> so it keeps its direction in RTL text.
function setPct(el,k){const n=String(Number(S.depositPct)||50),s=tr(k,{pct:'\u0001'}),m=s.match(/%\s?\u0001|\u0001\s?[%٪]/);
  if(!m){el.textContent=s.replace('\u0001',n);return}
  const b=document.createElement('bdi');b.textContent=m[0].replace('\u0001',n);el.replaceChildren(s.slice(0,m.index),b,s.slice(m.index+m[0].length))}
const rtl=()=>!!(K.langs.find(l=>l.c===st.lang)||{}).rtl;
const base=()=>S.site||(location.origin+location.pathname);
const stops=g=>[...$(g).children].map(s=>s.getAttribute('stop-color'));
const fname=f=>rtl()?f.ar:f.en;
const shown=()=>st.name.trim()||'اسمك';

$('langList').innerHTML=K.langs.map(l=>`<li><button type="button" role="option" data-l="${l.c}" lang="${l.c}" dir="${l.rtl?'rtl':'ltr'}"><span>${l.n}</span><small>${l.c}</small></button></li>`).join('');
function langOpen(o){$('langList').hidden=!o;$('langBtn').setAttribute('aria-expanded',String(o));if(o)($('langList').querySelector('[aria-selected=true]')||$('langList').querySelector('button')).focus()}
$('langBtn').addEventListener('click',()=>langOpen($('langList').hidden));
$('langList').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;st.lang=b.dataset.l;ls.set('khatt_lang',st.lang);if(/^https?:/.test(location.protocol)&&(pathLang===''||codes.includes(pathLang)))history.replaceState(null,'',(st.lang==='en'?'/':'/'+st.lang)+location.hash);langOpen(false);$('langBtn').focus();render()});
$('langList').addEventListener('keydown',e=>{const bs=[...$('langList').querySelectorAll('button')],i=bs.indexOf(document.activeElement);
  if(e.key==='Escape'){langOpen(false);$('langBtn').focus()}else if(e.key==='ArrowDown'){e.preventDefault();bs[(i+1)%bs.length].focus()}else if(e.key==='ArrowUp'){e.preventDefault();bs[(i-1+bs.length)%bs.length].focus()}});
document.addEventListener('click',e=>{if(!e.target.closest('.lp'))langOpen(false)});

const ISO=K.countries; // single list in content.js, also enforced by /api/order and the database
const myRegion=((navigator.languages||[navigator.language||''])[0].split('-')[1]||'').toUpperCase();
function fillCountries(){
  const sel=$('fc'),cur=sel.value||(ISO.includes(myRegion)?myRegion:'');let dn;try{dn=new Intl.DisplayNames([st.lang],{type:'region'})}catch(e){dn={of:c=>c}}
  const list=ISO.map(c=>[c,dn.of(c)||c]).sort((a,b)=>a[1].localeCompare(b[1],st.lang));
  sel.innerHTML='<option value="">—</option>'+list.map(([c,n])=>`<option value="${c}">${n.replace(/</g,'')}</option>`).join('');sel.value=cur;
}
function render(){
  document.documentElement.lang=st.lang;document.documentElement.dir=rtl()?'rtl':'ltr';$('langCur').textContent=K.langs.find(l=>l.c===st.lang).n;$('langList').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.l===st.lang)));fillCountries();
  document.querySelectorAll('[data-t]').forEach(el=>{if(el.dataset.t==='preBtn')setPct(el,'preBtn');else el.textContent=tr(el.dataset.t)});
  document.querySelectorAll('[data-ta]').forEach(el=>el.setAttribute('aria-label',tr(el.dataset.ta)));
  document.querySelectorAll('a[data-g]').forEach(a=>a.setAttribute('href',(st.lang==='en'?'':'/'+st.lang)+'/'+a.dataset.g));
  document.querySelectorAll('[data-t=navTrack]').forEach(a=>a.setAttribute('href',st.lang==='en'?'/track':'/track?lang='+st.lang));
  renderStyles();
  if(!onMetals().some(m=>m.id===st.metal))st.metal=onMetals()[0].id;
  $('metals').closest('fieldset').hidden=onMetals().length<2;
  [...$('f').querySelectorAll('fieldset')].filter(x=>!x.hidden).forEach((x,i)=>x.querySelector('legend b').textContent=i+1);
  $('metals').innerHTML=onMetals().map(m=>`<button type="button" class="opt metal" data-m="${m.id}" aria-pressed="${m.id===st.metal}"><svg viewBox="0 0 220 80" aria-hidden="true"><text x="110" y="56" text-anchor="middle" direction="rtl" fill="url(#${m.g})" filter="url(#metalS)"></text></svg><span class="nm"></span><span class="pr">${money(S.prices[m.id])}</span><p></p></button>`).join('');
  $('metals').querySelectorAll('.metal').forEach(b=>{b.querySelector('.nm').textContent=tr('m_'+b.dataset.m);b.querySelector('p').textContent=tr('md_'+b.dataset.m)});
  $('chainsO').innerHTML=CHAINS.map(c=>`<button type="button" class="opt" data-c="${c}" aria-pressed="${c===st.chain}"></button>`).join('');
  $('chainsO').querySelectorAll('.opt').forEach(b=>{const [a,...r]=tr('cl'+b.dataset.c).split(' · ');b.innerHTML='<b></b><small></small>';b.querySelector('b').textContent=a;b.querySelector('small').textContent=r.join(' · ')});
  draw();renderDrop();renderReturning();
}
// realistic cable chain: individual oval links laid along the curve, alternating flat / edge-on
const SVGNS='http://www.w3.org/2000/svg';
function chainPath(d,id){
  const g=stops(id),hi=g[0],mid=g[Math.floor(g.length/2)],lo=g[g.length-2]||mid;
  const p=document.createElementNS(SVGNS,'path');p.setAttribute('d',d);$('svg').appendChild(p);
  const L=p.getTotalLength(),step=5.2;let out='';
  for(let l=0,i=0;l<L;l+=step,i++){
    const a=p.getPointAtLength(l),b=p.getPointAtLength(Math.min(L,l+.5)),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    const flat=i%2===0,rx=3.6,ry=flat?2.1:.85;
    out+=`<g transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})"><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="#1a0508" stroke-opacity=".35" stroke-width="1.5" transform="translate(.6 1.2)"/><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${flat?mid:lo}" stroke-width="1.25"/>${flat?`<path d="M${-rx*.55},${-ry*.85} A${rx},${ry} 0 0 1 ${rx*.55},${-ry*.85}" fill="none" stroke="${hi}" stroke-width=".8" stroke-linecap="round"/>`:''}</g>`;
  }
  p.remove();return out}
function draw(){
  const f=FONTS.find(x=>x.id===st.font),m=METALS.find(x=>x.id===st.metal),t=$('tx'),name=shown();
  t.textContent=name;$('svg').setAttribute('aria-label',`${tr('ms_'+st.metal)} · ${name}`);t.style.fontFamily=f.f;t.style.fontWeight=f.w;t.setAttribute('fill',`url(#${m.g})`);t.setAttribute('stroke',`url(#${m.g})`);
  let fs=124;t.setAttribute('font-size',fs);let b=t.getBBox();
  if(b.width>440){fs=Math.max(48,fs*440/b.width);t.setAttribute('font-size',fs);b=t.getBBox()}
  t.setAttribute('stroke-width',(fs*.045).toFixed(1)); // a cut pendant is a solid plate: thicken thin hairlines like a jeweller does
  // letters that do not join to the next one leave loose pieces; a real pendant is one piece, so add a thin base bar like jewellers do
  const loose=/[\u0627\u0623\u0625\u0622\u062F\u0630\u0631\u0632\u0648\u0624\u0629 ]/.test(name.slice(0,-1))||!/[\u0600-\u06FF]/.test(name),bar=$('bar');
  const bh=Math.max(4,fs*.06),by=330-fs*.02-bh/2;
  loose?bar.removeAttribute('hidden'):bar.setAttribute('hidden','');if(loose){bar.setAttribute('x',b.x+fs*.04);bar.setAttribute('width',Math.max(0,b.width-fs*.08));bar.setAttribute('y',by);bar.setAttribute('height',bh);bar.setAttribute('fill',`url(#${m.g})`)}
  const y=loose?by+bh/2:b.y+b.height*.4,xl=(loose?b.x+fs*.04:b.x)-7,xr=(loose?b.x+b.width-fs*.04:b.x+b.width)+7,s=`url(#${m.g})`;
  ['rL','rR'].forEach((id,i)=>{$(id).setAttribute('cx',i?xr:xl);$(id).setAttribute('cy',y);$(id).setAttribute('stroke',s)});
  $('chains').innerHTML=chainPath(`M48,-10 C70,140 ${xl-90},${y-50} ${xl-7},${y-2}`,m.g)+chainPath(`M552,-10 C530,140 ${xr+90},${y-50} ${xr+7},${y-2}`,m.g);
  styleGlyphs();
  $('metals').querySelectorAll('text').forEach(el=>{const fsz=Math.min(46,300/Math.max(2,name.length));el.textContent=name;el.style.fontFamily=f.f;el.style.fontWeight=f.w;el.setAttribute('font-size',fsz)});
  const cc=$('fc').value,item=Number(S.prices[m.id]),ship=cc?shipFor(cc):0,price=money(item+ship);
  $('pr').textContent=price;$('barPr').textContent=price;$('barSub').textContent=tr('ms_'+m.id)+' · '+tr('barSub');
  document.querySelectorAll('[data-t=barSub],[data-t=pay]').forEach(el=>el.textContent=tr(el.dataset.t));setPct($('preBtn').querySelector('[data-t=preBtn]'),'preBtn');
  $('shipLine').textContent=cc?tr('shipLine',{country:cname(cc),ship:money(ship)}):tr('shipPick');
}
function zoneOf(cc){return Object.keys(K.zones||{}).find(z=>K.zones[z].includes(cc))||'ROW'}
function shipFor(cc){return Number((S.shipping||{})[zoneOf(cc)]??0)}
function cname(cc){try{return new Intl.DisplayNames([st.lang],{type:'region'}).of(cc)}catch(e){return cc}}
function trackUrl(ref,tok){return `${siteRoot()}/track?o=${encodeURIComponent(ref)}&t=${encodeURIComponent(tok)}`}
function siteRoot(){return (S.site||location.origin+location.pathname.replace(/\/[^/]*$/,'')).replace(/\/$/,'')}
function renderDrop(){const r=reserved??37,size=Number(S.dropSize)||100,n=Math.max(0,size-r);$('left').textContent=n?tr('dropLeft',{n}):tr('dropFull')}
function renderReturning(){
  if(!ls.get('khatt_me'))return;
  try{const tk=JSON.parse(ls.get('khatt_track')||'null');if(tk){$('trackBtn').href=trackUrl(tk.o,tk.t);$('trackBtn').hidden=false;if(tk.n&&$('okNo').hidden){$('okNo').textContent=tr('orderNo',{no:orderNo(tk.n)});$('okNo').hidden=false}}}catch(e){}
  $('done').hidden=false;
}
// lettering style: a select-only combobox (WAI-ARIA APG pattern); each option shows the typed name in that font
const styleBtn=$('styleBtn'),styleList=$('styleList');let styleAct=0;
function renderStyles(){
  styleList.innerHTML=FONTS.map(f=>`<li role="option" id="sty-${f.id}" data-f="${f.id}" aria-selected="${f.id===st.font}"><span class="g" aria-hidden="true" style="font-family:${f.f.replace(/"/g,"'")};font-weight:${f.w}"></span><small></small></li>`).join('');
  styleList.querySelectorAll('li').forEach((li,i)=>{li.querySelector('small').textContent=fname(FONTS[i])});
  $('styleCur').textContent=fname(FONTS.find(f=>f.id===st.font));
  if(!styleList.hidden)styleMark();
  styleGlyphs();
}
function styleGlyphs(){const n=shown();styleList.querySelectorAll('.g').forEach(g=>g.textContent=n)}
function styleMark(){const lis=[...styleList.children];lis.forEach((li,i)=>li.classList.toggle('act',i===styleAct));styleBtn.setAttribute('aria-activedescendant',lis[styleAct].id);lis[styleAct].scrollIntoView({block:'nearest'})}
function styleOpen(o){styleList.hidden=!o;styleBtn.setAttribute('aria-expanded',String(o));if(o){styleAct=Math.max(0,FONTS.findIndex(f=>f.id===st.font));styleMark()}else styleBtn.removeAttribute('aria-activedescendant')}
function stylePick(i){st.font=FONTS[i].id;renderStyles();draw()}
styleBtn.addEventListener('click',()=>styleOpen(styleList.hidden));
styleBtn.addEventListener('keydown',e=>{
  const open=!styleList.hidden,last=FONTS.length-1,move=i=>{e.preventDefault();if(!open)return styleOpen(true);styleAct=i;styleMark()};
  if(e.key==='ArrowDown')move(Math.min(last,styleAct+1));else if(e.key==='ArrowUp')move(Math.max(0,styleAct-1));
  else if(e.key==='Home'&&open)move(0);else if(e.key==='End'&&open)move(last);
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(open){stylePick(styleAct);styleOpen(false)}else styleOpen(true)}
  else if(e.key==='Escape'&&open){e.preventDefault();styleOpen(false)}
  else if(e.key==='Tab'&&open){stylePick(styleAct);styleOpen(false)}
});
styleList.addEventListener('mousedown',e=>e.preventDefault()); // keep focus on the combobox
styleList.addEventListener('click',e=>{const li=e.target.closest('[data-f]');if(!li)return;stylePick(FONTS.findIndex(f=>f.id===li.dataset.f));styleOpen(false);styleBtn.focus()});
styleBtn.addEventListener('blur',()=>styleOpen(false));
document.addEventListener('click',e=>{if(!e.target.closest('.sty'))styleOpen(false)});
function press(box,attr,val){box.querySelectorAll('.opt').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset[attr]===val)))}


$('nm').addEventListener('input',e=>{st.name=e.target.value;draw()});
$('nmClear').addEventListener('click',()=>{st.name='';$('nm').value='';draw();$('nm').focus()});
$('metals').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){st.metal=b.dataset.m;press($('metals'),'m',st.metal);draw()}});
$('chainsO').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){st.chain=b.dataset.c;press($('chainsO'),'c',st.chain)}});
$('fc').addEventListener('change',draw);
$('gift').addEventListener('change',e=>{$('giftBox').hidden=!e.target.checked});
$('barBtn').addEventListener('click',()=>{$('f').requestSubmit()});
// the hero button goes to the order slip and puts focus on its first choice
$('preBtn').addEventListener('click',e=>{
  e.preventDefault();const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  ($('f').hidden?$('done'):$('order')).scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});
  const first=$('f').hidden?null:$('f').querySelector('fieldset:not([hidden]) .opt[aria-pressed=true]');if(first)first.focus({preventScroll:true});
});
// hide the phone bar while the hero button or the real order button is on screen
const seen=new Map();
const barIO=new IntersectionObserver(es=>{es.forEach(en=>seen.set(en.target,en.isIntersecting));$('bar').classList.toggle('show',![...seen.values()].some(Boolean)&&$('done').hidden)},{threshold:0});
[$('totalBox'),$('preBtn')].forEach(el=>barIO.observe(el));

const okMail=v=>/^\S+@\S+\.\S+$/.test(v);
const code=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789';let s='';crypto.getRandomValues(new Uint8Array(7)).forEach(n=>s+=a[n%a.length]);return s};
function fail(msg,el){$('er').textContent=msg;if(!el)return;el.focus({preventScroll:true});el.scrollIntoView({behavior:'smooth',block:'center'})}
const ss={get:k=>{try{return sessionStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}},del:k=>{try{sessionStorage.removeItem(k)}catch(e){}}};
// ٠١٢ (Arabic) and ۰۱۲ (Urdu/Persian) digits count as 0-9 in phone numbers and postcodes
const latinDigits=s=>s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g,d=>String(d.charCodeAt(0)&15));
const orderNo=n=>n?'KH-'+String(n).padStart(4,'0'):'';

// one id per order form session: a retry or a refresh mid-submit returns the same order instead of a second one
const uuid=()=>{if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`};
const clientOrderId=()=>{let id=ss.get('khatt_coid');if(!/^[0-9a-f-]{36}$/i.test(id||'')){id=uuid();ss.set('khatt_coid',id)}return id};

// Turnstile (bot check): loaded only once the visitor reaches the last step
const TS_KEY=CFG.TURNSTILE_SITE_KEY||'';
let tsP=null,tsId=null,tsTok='',tsWait=[];
function tsLoad(){
  if(!TS_KEY)return Promise.resolve();
  if(tsP)return tsP;
  tsP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=ok;s.onerror=no;document.head.appendChild(s)})
    .then(()=>{tsId=window.turnstile.render('#ts',{sitekey:TS_KEY,action:'order',appearance:'interaction-only','refresh-expired':'auto',
      callback:t=>{tsTok=t;tsWait.splice(0).forEach(f=>f(t))},'expired-callback':()=>{tsTok=''},'error-callback':()=>{tsTok=''}})})
    .catch(()=>{tsP=null});
  return tsP;
}
async function tsToken(){if(!TS_KEY)return '';await tsLoad();if(tsTok)return tsTok;return new Promise(r=>{tsWait.push(r);setTimeout(()=>r(tsTok),15000)})}
function tsReset(){tsTok='';try{if(tsId!=null)window.turnstile.reset(tsId)}catch(e){}}
$('s5').addEventListener('focusin',tsLoad,{once:true});
new IntersectionObserver((es,ob)=>{if(es.some(en=>en.isIntersecting)){tsLoad();ob.disconnect()}},{rootMargin:'200px'}).observe($('totalBox'));

const ERR={captcha_failed:'eCaptcha',rate_limited:'eRate',drop_full:'eFull',metal_unavailable:'eMetal'};
const FIELD={name:['e1','nm'],name_ar:['e1','nm'],name_en:['e1','fe'],full_name:['e5','fn'],email:['e3','fmail'],phone:['e6','fp'],country:['e2','fc'],city:['e7','fcity'],address:['e7','faddr'],postal_code:['eField','fzip'],gift_note:['eField','gnote'],metal:['eMetal','metals']};

function showDone(d,mail,name){
  if(d.ref){ls.set('khatt_me',d.ref);if(d.view_token)ls.set('khatt_track',JSON.stringify({o:d.ref,t:d.view_token,n:d.order_no}))}
  if(d.ref&&d.view_token){$('trackBtn').href=trackUrl(d.ref,d.view_token);$('trackBtn').hidden=false}
  $('okNo').textContent=d.order_no?tr('orderNo',{no:orderNo(d.order_no)}):'';$('okNo').hidden=!d.order_no;
  const dep=depOf(Number(d.price)+Number(d.shipping));
  if(d.duplicate)$('okTxt').textContent=tr('dupT');
  else $('okTxt').textContent=(S.depositUrl?tr('payNote',{dep:money(dep)})+' ':'')+tr('okT',{email:mail,name});
  if(S.depositUrl&&!d.duplicate){$('payBtn').href=payLink(S.depositUrl,dep);$('payBtn').textContent=tr('pay',{dep:money(dep)});$('payBtn').removeAttribute('data-t');$('payBtn').hidden=false}
  $('f').hidden=true;$('orderH').hidden=true;$('done').hidden=false;$('bar').classList.remove('show');renderReturning();
  if(!(d.ref&&d.view_token))$('trackBtn').hidden=true; // not this visitor's order to track
  $('done').scrollIntoView({behavior:'smooth',block:'start'});
}

let sending=false;
$('f').addEventListener('submit',async e=>{
  e.preventDefault();if(sending)return;
  const v=id=>$(id).value.trim();
  const ar=v('nm'),en=v('fe'),mail=v('fmail'),c=v('fc'),full=v('fn'),phone=latinDigits(v('fp')),city=v('fcity'),addr=v('faddr'),zip=latinDigits(v('fzip'));
  if(!ar&&!en){$('noar').open=true;return fail(tr('e1'),$('nm'))}
  if(full.length<3)return fail(tr('e5'),$('fn'));
  if(!okMail(mail))return fail(tr('e3'),$('fmail'));
  if(phone.replace(/\D/g,'').length<7||/[^0-9+()./ -]/.test(phone))return fail(tr('e6'),$('fp'));
  if(!c)return fail(tr('e2'),$('fc'));
  if(!city)return fail(tr('e7'),$('fcity'));
  if(addr.length<5)return fail(tr('e7'),$('faddr'));
  $('er').textContent='';
  const btn=$('fsub');sending=true;btn.disabled=true;btn.textContent=tr('saving');
  const done=()=>{sending=false;btn.disabled=false;btn.textContent=tr('orderBtn')};
  const gift=$('gift').checked,name=ar||en;
  if(v('hp')){ // a bot filled the hidden field: pretend it worked, send nothing
    showDone({ref:code(),price:S.prices[st.metal],shipping:shipFor(c)},mail,name);return done()}
  if(!live){ // demo mode without Supabase: nothing is saved
    showDone({ref:code(),view_token:code()+code()+code()+code(),price:S.prices[st.metal],shipping:shipFor(c)},mail,name);return done()}
  for(let attempt=0;attempt<2;attempt++){
    const body={client_order_id:clientOrderId(),turnstile:await tsToken(),name_ar:ar,name_en:en,font:st.font,metal:st.metal,chain:st.chain,
      full_name:full,email:mail,phone,country:c,city,address:addr,postal_code:zip,lang:st.lang,gift,gift_note:gift?v('gnote'):'',ref:ls.get('khatt_ref'),website:v('hp')};
    let res,d={};
    try{res=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});d=await res.json().catch(()=>({}))}
    catch(err){fail(tr('e4'));return done()} // offline: the same client_order_id is sent again on the next try
    if(res.ok&&(d.ref||d.duplicate)){ss.del('khatt_coid');if(!d.duplicate&&!d.replay)reserved=(reserved||0)+1;showDone(d,mail,name);return done()}
    tsReset();
    if(d.error==='invalid_field'&&d.field==='client_order_id'&&!attempt){ss.del('khatt_coid');continue} // stale id from an earlier order in this tab
    if(d.error==='drop_full'){reserved=Number(S.dropSize)||reserved;renderDrop()}
    if(d.error==='invalid_field'&&FIELD[d.field]){const [k,id]=FIELD[d.field];fail(tr(k),$(id))}
    else fail(tr(ERR[d.error]||(d.error==='invalid_field'?'eField':'e4')));
    return done();
  }
  fail(tr('e4'));done();
});

// share card 1080×1350
let cardBlob=null;
const loadImg=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function makeCard(){
  const f=FONTS.find(x=>x.id===st.font),m=METALS.find(x=>x.id===st.metal),name=shown(),bf=rtl()?'"IBM Plex Sans Arabic"':'Figtree';
  try{await Promise.all([document.fonts.load(`${f.w} 200px ${f.f}`,name),document.fonts.load(`500 48px ${bf}`,tr('cardLine')),document.fonts.load(`400 34px ${bf}`,tr('cardSub'))])}catch(e){}
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');
  const bg=x.createRadialGradient(540,500,60,540,620,950);bg.addColorStop(0,'#80262e');bg.addColorStop(.55,'#4a1217');bg.addColorStop(1,'#2a080b');x.fillStyle=bg;x.fillRect(0,0,1080,1350);
  // render the lit SVG pendant itself so the card matches the preview
  const svg=$('svg').cloneNode(true);svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width','1080');svg.setAttribute('height','1350');svg.setAttribute('viewBox','0 -20 600 750');
  const defs=document.querySelector('svg defs').cloneNode(true);svg.insertBefore(defs,svg.firstChild);svg.querySelector('#velv').remove(); // the card keeps its own velvet background
  const t=svg.querySelector('#tx');t.style.fontFamily='';t.setAttribute('font-family',f.f.replace(/"/g,''));t.setAttribute('font-weight',f.w);
  const img=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg)));
  if(img)x.drawImage(img,0,0,1080,1350);
  else{x.font=`${f.w} 220px ${f.f}`;x.textAlign='center';x.direction='rtl';const g=x.createLinearGradient(0,450,0,700);stops(m.g).forEach((s,i,a)=>g.addColorStop(i/(a.length-1),s));x.fillStyle=g;x.fillText(name,540,660)}
  x.textAlign='center';x.direction=rtl()?'rtl':'ltr';x.fillStyle='#fed7b8';
  x.font=`500 48px ${bf}`;x.fillText(tr('cardLine'),540,1040);
  x.globalAlpha=.75;x.font=`400 34px ${bf}`;x.fillText(tr('cardSub'),540,1095);x.globalAlpha=1;
  const lg=await loadImg(LOGO_IMG);if(lg)x.drawImage(lg,390,1150,300,120);
  $('cardImg').src=c.toDataURL('image/png');$('cardImg').alt=tr('cardLine')+': '+name;
  c.toBlob(b=>cardBlob=b,'image/png');
  try{$('dlg').showModal()}catch(e){$('dlg').setAttribute('open','')}
}
$('mkCard').addEventListener('click',makeCard);
$('cardClose').addEventListener('click',()=>$('dlg').close());
$('cardShare').addEventListener('click',async()=>{
  if(!cardBlob)return;const file=new File([cardBlob],'khatt-name.png',{type:'image/png'});
  const me=ls.get('khatt_me'),url=me?`${base()}?ref=${me}`:base();
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:url});return}}catch(e){}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(cardBlob);a.download='khatt-name.png';document.body.appendChild(a);a.click();a.remove()}catch(e){}
});

async function connect(){
  if(!CFG.SUPABASE_URL||!CFG.SUPABASE_ANON_KEY)return;
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);live=true;$('sampleNote').hidden=true;
  const [c,s]=await Promise.all([sb.from('site_content').select('lang,data'),sb.from('site_settings').select('data').eq('id',1).maybeSingle()]);
  if(c.data)c.data.forEach(r=>mergeContent({[r.lang]:r.data}));
  if(s.data)mergeSettings(s.data.data);
  const {data}=await sb.rpc('drop_stats',{d:S.dropName});if(data)reserved=data.reserved;
  render();
}

render();
if(ls.get('khatt_me'))$('f').hidden=false; // returning customer can still order another piece
document.fonts.ready.then(draw);
FONTS.forEach(f=>document.fonts.load(`${f.w} 40px ${f.f}`,'نور').then(draw).catch(()=>{}));
connect().catch(()=>{});
}

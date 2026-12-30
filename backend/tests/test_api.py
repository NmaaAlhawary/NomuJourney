APP = {"nid": "9991234567", "pathway": "data", "info": {"nameAr": "سارة أحمد علي", "nameEn": "Sara Ali", "gender": "f", "referral": "TTU-07", "phone": "791234567", "email": "s@example.com"},
       "submission": {"kind": "letter", "text": "x" * 90, "at": "2026-12-30T00:00:00Z"}}


def test_login_rejects_bad_password(client):
    assert client.post("/api/auth/staff", json={"email": "selection@htux.org", "password": "nope"}).status_code == 401


def test_admin_needs_token(client):
    assert client.get("/api/admin/bootstrap").status_code == 401


def test_full_flow(client, staff):
    # upload + apply: the file moves under the new reference
    up = client.post("/api/uploads", files={"file": ("cv.pdf", b"%PDF-1.4 test", "application/pdf")}).json()
    r = client.post("/api/applications", json={**APP, "info": {**APP["info"], "cv": up}})
    assert r.status_code == 201
    ref = r.json()["ref"]
    assert r.json()["info"]["cv"]["key"].startswith(ref + "/")
    assert client.get("/api/applications/nid-exists", params={"nid": APP["nid"]}).json()["exists"]
    assert client.post("/api/applications", json=APP).status_code == 409

    # staff decide, rate, tag, note, message
    assert client.put(f"/api/admin/decisions/{ref}", json={"decision": "accept"}, headers=staff).status_code == 200
    client.put(f"/api/admin/ratings/{ref}", json={"v": 4}, headers=staff)
    client.put(f"/api/admin/tags/{ref}", json={"tags": ["strong"]}, headers=staff)
    client.post(f"/api/admin/notes/{ref}", json={"text": "good letter"}, headers=staff)
    client.post("/api/admin/messages", json={"items": [{"ref": ref, "text": "Congratulations"}]}, headers=staff)
    b = client.get("/api/admin/bootstrap", headers=staff).json()
    assert b["decisions"][ref]["decision"] == "accept" and b["decisions"][ref]["by"] == "selection@htux.org"
    assert b["ratings"][ref]["v"] == 4 and b["tags"][ref] == ["strong"] and b["notes"][ref][0]["text"] == "good letter"

    # the applicant sees decision + message, and can open their own file but not someone else's
    s = client.post("/api/status", json={"ref": ref, "nid": APP["nid"]}).json()
    assert s["decision"]["decision"] == "accept" and s["messages"][0]["text"] == "Congratulations"
    me = {"Authorization": f"Bearer {s['token']}"}
    assert client.get(f"/api/files/{s['application']['info']['cv']['key']}", headers=me).status_code == 200
    assert client.get("/api/files/NOMU-26-OTHER/x", headers=me).status_code == 401
    assert client.post("/api/status", json={"ref": ref, "nid": "0000000000"}).status_code == 404


def test_resubmit_clears_update_request(client, staff):
    ref = client.post("/api/applications", json=APP).json()["ref"]
    client.put(f"/api/admin/decisions/{ref}", json={"decision": "update", "fields": ["cv"]}, headers=staff)
    assert client.put(f"/api/applications/{ref}", json=APP).status_code == 200
    assert client.post("/api/status", json={"ref": ref, "nid": APP["nid"]}).json()["decision"] is None


def test_ambassador_sees_only_own(client):
    client.post("/api/applications", json=APP)
    client.post("/api/applications", json={**APP, "nid": "9990000001", "info": {**APP["info"], "referral": "MUT-01"}})
    tok = client.post("/api/auth/ambassador", json={"code": "ttu-07"}).json()["token"]
    h = {"Authorization": f"Bearer {tok}"}
    b = client.get("/api/ambassador/bootstrap", headers=h).json()
    assert len(b["mine"]) == 1 and "phone" not in b["mine"][0]["info"]
    assert [{k: x[k] for k in ("referral", "sprint")} for x in b["board"]] == [{"referral": "MUT-01", "sprint": 0}]
    assert "phone" not in str(b["board"]) and len(b["ambassadors"]) == 30
    assert client.post("/api/auth/ambassador", json={"code": "XYZ-99"}).status_code == 401


def test_viewer_cannot_decide_and_team_rules(client, staff):
    r = client.put("/api/admin/staff", json=[{"email": "selection@htux.org", "name": "Lead", "role": "admin"},
                                             {"email": "v@htux.org", "name": "Viewer", "role": "viewer", "password": "viewer-pass-1"}], headers=staff)
    assert r.status_code == 200
    v = client.post("/api/auth/staff", json={"email": "v@htux.org", "password": "viewer-pass-1"}).json()["token"]
    assert client.put("/api/admin/decisions/D001", json={"decision": "accept"}, headers={"Authorization": f"Bearer {v}"}).status_code == 403
    assert client.put("/api/admin/staff", json=[{"email": "v@htux.org", "name": "V", "role": "viewer"}], headers=staff).status_code == 422


def test_assign_ambassadors(client, staff):
    r = client.post("/api/admin/ambassadors", json={"nameAr": "سفير جديد", "nameEn": "New One", "uni": "ttu"}, headers=staff)
    assert r.status_code == 201 and r.json()["code"] == "TTU-11"
    assert client.patch("/api/admin/ambassadors/TTU-11", json={"uni": "ahu"}, headers=staff).json()["uni"] == "ahu"
    assert client.post("/api/auth/ambassador", json={"code": "TTU-11"}).status_code == 200
    client.patch("/api/admin/ambassadors/TTU-11", json={"active": False}, headers=staff)
    assert client.post("/api/auth/ambassador", json={"code": "TTU-11"}).status_code == 401
    assert client.post("/api/admin/ambassadors", json={"nameAr": "x", "uni": "nowhere"}, headers=staff).status_code == 422

from datetime import date, timedelta
import pytest
from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.models import Product, Shop, User


@pytest.fixture
def client():
    app = create_app(TestConfig, seed_data=False)
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def _register_and_login(client, name, email, password, role="customer", shop=None):
    payload = {
        "name": name,
        "email": email,
        "password": password,
        "role": role,
        "locality": "Indiranagar",
        "pincode": "560038",
    }
    if shop:
        payload["shop"] = shop
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 201, res.get_json()
    return res.get_json()


def test_expiry_validation_and_auto_sweep(client):
    # Create verified shopkeeper directly
    with client.application.app_context():
        sk = User(name="Owner", email="owner@test.com", role="shopkeeper")
        sk.set_password("secret123")
        db.session.add(sk)
        db.session.flush()
        shop = Shop(
            owner_id=sk.id,
            name="Test Kirana",
            address="12 Main Rd",
            locality="Indiranagar",
            pincode="560038",
            phone="9999999999",
            verification_status="verified",
        )
        db.session.add(shop)
        db.session.commit()

    login_res = client.post("/api/auth/login", json={"email": "owner@test.com", "password": "secret123"})
    token = login_res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Reject already-expired product on creation
    past_date = (date.today() - timedelta(days=2)).isoformat()
    bad_res = client.post("/api/shopkeeper/products", headers=headers, json={
        "name": "Expired Milk",
        "category": "Dairy & Bakery",
        "unit": "1 L",
        "cost_price": 40,
        "mrp": 70,
        "selling_price": 45,
        "stock_quantity": 5,
        "expiry_date": past_date,
    })
    assert bad_res.status_code == 400

    # Create valid product
    future_date = (date.today() + timedelta(days=5)).isoformat()
    good_res = client.post("/api/shopkeeper/products", headers=headers, json={
        "name": "Fresh Atta",
        "category": "Staples & Grains",
        "unit": "5 kg",
        "cost_price": 180,
        "mrp": 250,
        "selling_price": 190,
        "stock_quantity": 4,
        "expiry_date": future_date,
    })
    assert good_res.status_code == 201
    prod_id = good_res.get_json()["product"]["id"]

    # Visible to customers
    list_res = client.get("/api/products")
    assert list_res.get_json()["total"] == 1

    # Simulate passage of time past expiry
    with client.application.app_context():
        p = Product.query.get(prod_id)
        p.expiry_date = date.today() - timedelta(days=1)
        db.session.commit()

    # Customer listing automatically sweeps and hides expired item
    list_after = client.get("/api/products")
    assert list_after.get_json()["total"] == 0


def test_end_to_end_order_pickup_and_admin_verification(client):
    with client.application.app_context():
        admin = User(name="Admin", email="admin@test.com", role="admin")
        admin.set_password("admin123")
        db.session.add(admin)
        db.session.commit()

    admin_token = client.post("/api/auth/login", json={"email": "admin@test.com", "password": "admin123"}).get_json()["access_token"]

    sk_data = _register_and_login(
        client,
        "Ramesh",
        "ramesh@test.com",
        "shop123",
        role="shopkeeper",
        shop={
            "name": "Ramesh Kirana",
            "address": "100 Ft Rd",
            "locality": "Indiranagar",
            "pincode": "560038",
            "latitude": 12.9784,
            "longitude": 77.6408,
            "phone": "9888888888",
        },
    )
    sk_token = sk_data["access_token"]
    shop_id = sk_data["shop"]["id"]

    # Portal-strict login integrity: shopkeeper cannot sign in on customer or admin portal
    wrong_portal = client.post("/api/auth/login", json={
        "email": "ramesh@test.com",
        "password": "shop123",
        "portal": "customer",
    })
    assert wrong_portal.status_code == 403

    # Integrity check: pending (unverified) store CANNOT add products yet
    prod_payload = {
        "name": "Sunflower Oil",
        "category": "Cooking Oils & Ghee",
        "unit": "1 L",
        "cost_price": 100,
        "mrp": 160,
        "selling_price": 110,
        "stock_quantity": 3,
        "expiry_date": (date.today() + timedelta(days=10)).isoformat(),
    }
    pending_res = client.post(
        "/api/shopkeeper/products",
        headers={"Authorization": f"Bearer {sk_token}"},
        json=prod_payload,
    )
    assert pending_res.status_code == 403

    # Admin verifies shop
    verify_res = client.patch(
        f"/api/admin/shops/{shop_id}/verify",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"verification_status": "verified"},
    )
    assert verify_res.status_code == 200

    # Now verified registered shop CAN add products
    prod_res = client.post(
        "/api/shopkeeper/products",
        headers={"Authorization": f"Bearer {sk_token}"},
        json=prod_payload,
    )
    assert prod_res.status_code == 201
    prod_id = prod_res.get_json()["product"]["id"]
    assert client.get("/api/products").get_json()["total"] == 1

    # Customer places pickup order
    cust_data = _register_and_login(client, "Priya", "priya@test.com", "cust123", role="customer")
    cust_token = cust_data["access_token"]

    order_res = client.post(
        "/api/orders",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={"items": [{"product_id": prod_id, "quantity": 2}], "pickup_slot": "Today, 6 PM - 8 PM"},
    )
    assert order_res.status_code == 201
    order = order_res.get_json()["orders"][0]
    assert order["total_amount"] == 220.0
    assert order["total_savings"] == 100.0

    # Stock decremented from 3 -> 1
    p_after = client.get(f"/api/products/{prod_id}").get_json()["product"]
    assert p_after["stock_quantity"] == 1

    # Shopkeeper moves order to ready_for_pickup -> collected
    s1 = client.patch(
        f"/api/shopkeeper/orders/{order['id']}/status",
        headers={"Authorization": f"Bearer {sk_token}"},
        json={"status": "ready_for_pickup"},
    )
    assert s1.status_code == 200
    s2 = client.patch(
        f"/api/shopkeeper/orders/{order['id']}/status",
        headers={"Authorization": f"Bearer {sk_token}"},
        json={"status": "collected"},
    )
    assert s2.status_code == 200
    assert s2.get_json()["order"]["status"] == "collected"


def test_2km_radius_filtering_and_order_range(client):
    with client.application.app_context():
        sk1 = User(name="Near Owner", email="near@test.com", role="shopkeeper")
        sk1.set_password("secret123")
        sk2 = User(name="Far Owner", email="far@test.com", role="shopkeeper")
        sk2.set_password("secret123")
        cust = User(name="Buyer", email="buyer@test.com", role="customer")
        cust.set_password("secret123")
        db.session.add_all([sk1, sk2, cust])
        db.session.flush()

        # Near shop: ~0.79 km from (12.9784, 77.6408)
        near_shop = Shop(
            owner_id=sk1.id,
            name="Near Kirana",
            address="12th Main",
            locality="Indiranagar",
            pincode="560038",
            latitude=12.9718,
            longitude=77.6382,
            phone="9999911111",
            verification_status="verified",
        )
        # Far shop: ~5.1 km away in Koramangala
        far_shop = Shop(
            owner_id=sk2.id,
            name="Far Kirana",
            address="80 Ft Rd",
            locality="Koramangala",
            pincode="560034",
            latitude=12.9352,
            longitude=77.6245,
            phone="9999922222",
            verification_status="verified",
        )
        db.session.add_all([near_shop, far_shop])
        db.session.flush()

        p_near = Product(
            shop_id=near_shop.id,
            name="Toned Milk",
            category="Dairy & Bakery",
            unit="1 L",
            cost_price=45,
            mrp=70,
            selling_price=48,
            stock_quantity=5,
            expiry_date=date.today() + timedelta(days=3),
        )
        p_far = Product(
            shop_id=far_shop.id,
            name="Toned Milk",
            category="Dairy & Bakery",
            unit="1 L",
            cost_price=45,
            mrp=70,
            selling_price=46,
            stock_quantity=5,
            expiry_date=date.today() + timedelta(days=3),
        )
        db.session.add_all([p_near, p_far])
        db.session.commit()
        near_prod_id = p_near.id
        far_prod_id = p_far.id

    # Query within 2 km of Indiranagar center: only Near Kirana appears
    shops_2km = client.get("/api/shops?lat=12.9784&lng=77.6408&radius_km=2").get_json()["shops"]
    assert len(shops_2km) == 1
    assert shops_2km[0]["name"] == "Near Kirana"
    assert shops_2km[0]["distance_km"] <= 2.0

    prods_2km = client.get("/api/products?lat=12.9784&lng=77.6408&radius_km=2").get_json()["products"]
    assert len(prods_2km) == 1
    assert prods_2km[0]["id"] == near_prod_id

    # Expanding radius to 6 km includes both
    shops_6km = client.get("/api/shops?lat=12.9784&lng=77.6408&radius_km=6").get_json()["shops"]
    assert len(shops_6km) == 2

    cust_token = client.post("/api/auth/login", json={"email": "buyer@test.com", "password": "secret123"}).get_json()["access_token"]
    headers = {"Authorization": f"Bearer {cust_token}"}

    # Ordering from Far Kirana (>2 km) is blocked when customer_lat/lng & max_radius_km=2
    blocked = client.post("/api/orders", headers=headers, json={
        "items": [{"product_id": far_prod_id, "quantity": 1}],
        "customer_lat": 12.9784,
        "customer_lng": 77.6408,
        "max_radius_km": 2,
    })
    assert blocked.status_code == 400

    # Ordering from Near Kirana (<=2 km) succeeds
    allowed = client.post("/api/orders", headers=headers, json={
        "items": [{"product_id": near_prod_id, "quantity": 1}],
        "customer_lat": 12.9784,
        "customer_lng": 77.6408,
        "max_radius_km": 2,
    })
    assert allowed.status_code == 201


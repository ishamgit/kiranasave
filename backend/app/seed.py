from datetime import date, timedelta
from .extensions import db
from .models import Complaint, Order, OrderItem, Product, Shop, User


def seed_database() -> None:
    """Populate realistic hyperlocal KiranaSave sample data if the database is empty."""
    if User.query.first() is not None:
        return

    today = date.today()

    # Users: 1 Admin, 3 Shopkeepers, 2 Customers
    admin = User(
        name="Aarav Mehta (Admin)",
        email="admin@kiranasave.in",
        phone="9800000001",
        role="admin",
        locality="Indiranagar",
        pincode="560038",
    )
    admin.set_password("admin123")

    sk1 = User(
        name="Ramesh Gupta",
        email="ramesh@kiranasave.in",
        phone="9845011223",
        role="shopkeeper",
        locality="Indiranagar",
        pincode="560038",
    )
    sk1.set_password("shop123")

    sk2 = User(
        name="Lakshmi Nair",
        email="lakshmi@kiranasave.in",
        phone="9845022334",
        role="shopkeeper",
        locality="Koramangala",
        pincode="560034",
    )
    sk2.set_password("shop123")

    sk3 = User(
        name="Suresh Patel",
        email="suresh@kiranasave.in",
        phone="9845033445",
        role="shopkeeper",
        locality="Jayanagar",
        pincode="560011",
    )
    sk3.set_password("shop123")

    sk4 = User(
        name="Meena Krishnan",
        email="meena@kiranasave.in",
        phone="9845044556",
        role="shopkeeper",
        locality="Indiranagar",
        pincode="560038",
    )
    sk4.set_password("shop123")

    cust1 = User(
        name="Priya Sharma",
        email="priya@kiranasave.in",
        phone="9900112233",
        role="customer",
        locality="Indiranagar",
        pincode="560038",
    )
    cust1.set_password("cust123")

    cust2 = User(
        name="Karthik Rao",
        email="karthik@kiranasave.in",
        phone="9900445566",
        role="customer",
        locality="Koramangala",
        pincode="560034",
    )
    cust2.set_password("cust123")

    db.session.add_all([admin, sk1, sk2, sk3, sk4, cust1, cust2])
    db.session.flush()

    # Shops: 3 verified (2 within 2km of Indiranagar center 12.9784, 77.6408; 1 in Koramangala ~5km away), 1 pending
    shop1 = Shop(
        owner_id=sk1.id,
        name="Sri Lakshmi Kirana & Provision Store",
        description="Neighborhood grocery store offering daily near-expiry dairy, staples, and packaged foods at cost price.",
        address="100 Feet Road, HAL 2nd Stage, Indiranagar",
        locality="Indiranagar",
        city="Bengaluru",
        pincode="560038",
        latitude=12.9784,
        longitude=77.6408,
        phone="9845011223",
        opening_hours="7:30 AM - 9:30 PM",
        verification_status="verified",
        admin_notes="Verified physical store license and GST details.",
    )

    shop2 = Shop(
        owner_id=sk2.id,
        name="Namma Fresh Mart & Kirana",
        description="Surplus & slow-moving household essentials, snacks, beverages, and breakfast items at deep discounts.",
        address="80 Feet Road, 4th Block, Koramangala",
        locality="Koramangala",
        city="Bengaluru",
        pincode="560034",
        latitude=12.9352,
        longitude=77.6245,
        phone="9845022334",
        opening_hours="8:00 AM - 10:00 PM",
        verification_status="verified",
        admin_notes="Verified storefront and hygiene standards.",
    )

    shop3 = Shop(
        owner_id=sk3.id,
        name="Patel General & Kirana Mart",
        description="Family-run kirana store in Jayanagar awaiting admin approval.",
        address="11th Main Road, 4th Block, Jayanagar",
        locality="Jayanagar",
        city="Bengaluru",
        pincode="560011",
        latitude=12.9250,
        longitude=77.5938,
        phone="9845033445",
        opening_hours="8:00 AM - 9:00 PM",
        verification_status="pending",
    )

    shop4 = Shop(
        owner_id=sk4.id,
        name="GreenBasket 12th Main Kirana",
        description="Walkable neighborhood provision store on 12th Main offering daily surplus staples and dairy.",
        address="12th Main Road, HAL 2nd Stage, Indiranagar",
        locality="Indiranagar",
        city="Bengaluru",
        pincode="560038",
        latitude=12.9718,
        longitude=77.6382,
        phone="9845044556",
        opening_hours="7:00 AM - 9:30 PM",
        verification_status="verified",
        admin_notes="Verified local store inside 2 km Indiranagar zone.",
    )

    db.session.add_all([shop1, shop2, shop3, shop4])
    db.session.flush()

    products = [
        Product(
            shop_id=shop1.id,
            name="Aashirvaad Shudh Chakki Atta",
            brand="Aashirvaad",
            category="Staples & Grains",
            unit="5 kg",
            description="Whole wheat atta pack with 12 days remaining before best-before date.",
            listing_type="near_expiry",
            cost_price=195.0,
            mrp=285.0,
            selling_price=200.0,
            stock_quantity=14,
            expiry_date=today + timedelta(days=12),
            image_url="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop2.id,
            name="Aashirvaad Shudh Chakki Atta",
            brand="Aashirvaad",
            category="Staples & Grains",
            unit="5 kg",
            description="Surplus stock from festival bulk order, fresh and sealed.",
            listing_type="surplus",
            cost_price=195.0,
            mrp=285.0,
            selling_price=215.0,
            stock_quantity=9,
            expiry_date=today + timedelta(days=25),
            image_url="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop1.id,
            name="Amul Taaza Toned Milk",
            brand="Amul",
            category="Dairy & Bakery",
            unit="1 L Tetra Pak",
            description="UHT toned milk carton near best-before date. Sealed and refrigerated.",
            listing_type="near_expiry",
            cost_price=48.0,
            mrp=74.0,
            selling_price=50.0,
            stock_quantity=22,
            expiry_date=today + timedelta(days=4),
            image_url="https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop2.id,
            name="Amul Taaza Toned Milk",
            brand="Amul",
            category="Dairy & Bakery",
            unit="1 L Tetra Pak",
            description="Near-expiry dairy clearance at cost price.",
            listing_type="near_expiry",
            cost_price=48.0,
            mrp=74.0,
            selling_price=48.0,
            stock_quantity=16,
            expiry_date=today + timedelta(days=3),
            image_url="https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop1.id,
            name="Fortune Sunlite Refined Sunflower Oil",
            brand="Fortune",
            category="Cooking Oils & Ghee",
            unit="1 L Pouch",
            description="Surplus inventory clearance. Ideal for monthly household cooking.",
            listing_type="surplus",
            cost_price=112.0,
            mrp=155.0,
            selling_price=118.0,
            stock_quantity=18,
            expiry_date=today + timedelta(days=40),
            image_url="https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop1.id,
            name="Britannia Whole Wheat Bread",
            brand="Britannia",
            category="Dairy & Bakery",
            unit="400 g",
            description="Fresh bakery loaf expiring tomorrow — grab at half MRP.",
            listing_type="near_expiry",
            cost_price=28.0,
            mrp=55.0,
            selling_price=28.0,
            stock_quantity=8,
            expiry_date=today + timedelta(days=1),
            image_url="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop2.id,
            name="Tata Sampann Toor Dal",
            brand="Tata Sampann",
            category="Staples & Grains",
            unit="1 kg",
            description="Unpolished high-protein toor dal, slow-moving stock discount.",
            listing_type="slow_moving",
            cost_price=125.0,
            mrp=189.0,
            selling_price=135.0,
            stock_quantity=15,
            expiry_date=today + timedelta(days=30),
            image_url="https://images.unsplash.com/photo-1585996521480-c788b76cc5f2?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop2.id,
            name="Kellogg's Corn Flakes Original",
            brand="Kellogg's",
            category="Snacks & Breakfast",
            unit="475 g",
            description="Breakfast cereal box with 10 days before best-before date.",
            listing_type="near_expiry",
            cost_price=110.0,
            mrp=195.0,
            selling_price=115.0,
            stock_quantity=11,
            expiry_date=today + timedelta(days=10),
            image_url="https://images.unsplash.com/photo-1521483451569-e33803c0330c?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop1.id,
            name="Red Label Natural Care Tea",
            brand="Brooke Bond",
            category="Beverages",
            unit="500 g",
            description="Slow-moving pack priced close to wholesale cost.",
            listing_type="slow_moving",
            cost_price=185.0,
            mrp=290.0,
            selling_price=199.0,
            stock_quantity=10,
            expiry_date=today + timedelta(days=45),
            image_url="https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop2.id,
            name="Surf Excel Easy Wash Detergent",
            brand="Surf Excel",
            category="Household & Cleaning",
            unit="1.5 kg",
            description="Surplus stock clearance on laundry detergent powder.",
            listing_type="surplus",
            cost_price=145.0,
            mrp=230.0,
            selling_price=155.0,
            stock_quantity=12,
            expiry_date=today + timedelta(days=90),
            image_url="https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop4.id,
            name="Aashirvaad Shudh Chakki Atta",
            brand="Aashirvaad",
            category="Staples & Grains",
            unit="5 kg",
            description="Surplus weekend stock within 2 km pickup zone.",
            listing_type="surplus",
            cost_price=195.0,
            mrp=285.0,
            selling_price=209.0,
            stock_quantity=10,
            expiry_date=today + timedelta(days=20),
            image_url="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80",
        ),
        Product(
            shop_id=shop4.id,
            name="Amul Taaza Toned Milk",
            brand="Amul",
            category="Dairy & Bakery",
            unit="1 L Tetra Pak",
            description="Near-expiry chilled tetra pack available for immediate store pickup.",
            listing_type="near_expiry",
            cost_price=48.0,
            mrp=74.0,
            selling_price=49.0,
            stock_quantity=14,
            expiry_date=today + timedelta(days=3),
            image_url="https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80",
        ),
        # Expired item to showcase automatic expiry validation
        Product(
            shop_id=shop1.id,
            name="Mother Dairy Fruit Yogurt (Expired Demo)",
            brand="Mother Dairy",
            category="Dairy & Bakery",
            unit="100 g",
            description="Automatically hidden from customer catalog once past expiry date.",
            listing_type="near_expiry",
            cost_price=20.0,
            mrp=40.0,
            selling_price=20.0,
            stock_quantity=5,
            expiry_date=today - timedelta(days=1),
            is_available=False,
            unavailable_reason="expired",
        ),
    ]

    db.session.add_all(products)
    db.session.flush()

    # Sample order for Priya at Shop 1
    sample_order = Order(
        order_code="KS-1001",
        pickup_code="482910",
        customer_id=cust1.id,
        shop_id=shop1.id,
        status="ready_for_pickup",
        payment_method="pay_at_store",
        total_amount=300.0,
        total_savings=133.0,
        pickup_slot="Today, 5:30 PM - 7:30 PM",
        notes="Please pack atta and milk separately.",
    )
    db.session.add(sample_order)
    db.session.flush()

    db.session.add_all([
        OrderItem(
            order_id=sample_order.id,
            product_id=products[0].id,
            product_name=products[0].name,
            unit=products[0].unit,
            quantity=1,
            unit_price=products[0].selling_price,
            mrp=products[0].mrp,
            expiry_date=products[0].expiry_date,
        ),
        OrderItem(
            order_id=sample_order.id,
            product_id=products[2].id,
            product_name=products[2].name,
            unit=products[2].unit,
            quantity=2,
            unit_price=products[2].selling_price,
            mrp=products[2].mrp,
            expiry_date=products[2].expiry_date,
        ),
    ])

    # Sample complaint for Admin monitoring demo
    sample_complaint = Complaint(
        user_id=cust2.id,
        shop_id=shop2.id,
        subject="Packaging slightly dented on cereal box",
        description="The outer carton of Kellogg's Corn Flakes had a minor dent, though the inner pouch was sealed.",
        status="open",
    )
    db.session.add(sample_complaint)
    db.session.commit()

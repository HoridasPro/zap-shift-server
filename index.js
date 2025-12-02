const express = require("express");
const cors = require("cors");
const app = express();
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const stripe = require("stripe")(process.env.STRIPE_SECRET);

const port = process.env.PORT || 5000;

// midleware
app.use(express.json());
app.use(cors());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.mulyrzf.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const db = client.db("zap-shift-server");
    const parcelsCollection = db.collection("parcels");

    // parcel api
    // app.get("/parcels", async (req, res) => {
    //   const query = {};
    //   const { email } = req.query;
    //   if (email) {
    //     query.senderEmail = email;
    //   }
    //   const options = { sort: { createdAt: -1 } };
    //   const cursor = parcelsCollection.find(query, options);
    //   const result = await cursor.toArray();
    //   res.send(result);
    // });

    app.get("/parcels", async (req, res) => {
      const query = {};
      const { email } = req.query;
      if (email) {
        query.senderEmail = email;
      }
      const options = { sort: { createdAt: -1 } };
      const cursor = parcelsCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });

    // for the payment
    app.get("/parcels/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await parcelsCollection.findOne(query);
      res.send(result);
    });

    // get parcel from the client server
    app.post("/parcels", async (req, res) => {
      const parcel = req.body;
      parcel.createdAt = new Date();
      const result = await parcelsCollection.insertOne(parcel);
      res.send(result);
    });

    // delete parcel
    app.delete("/parcels/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await parcelsCollection.deleteOne(query);
      res.send(result);
    });

    // payment for the stripe
    app.post("/create-checkout-session", async (req, res) => {
      const paymentInfo = req.body;
      const amount = parseInt(paymentInfo.cost) * 100;
      const session = await stripe.checkout.sessions.create({
        line_items: [
          {
            // Provide the exact Price ID (for example, price_1234) of the product you want to sell
            price_data: {
              currency: "USD",
              unit_amount: amount,
              product_data: {
                name: paymentInfo.parcelName,
              },
            },
            quantity: 1,
          },
        ],
        customer_email: paymentInfo.senderEmail,
        mode: "payment",
        metadata: {
          parcelId: paymentInfo.parcelId,
        },
        success_url: `${process.env.SIDE_DOMAIN}/dashboard/payment-success`,
        cancel_url: `${process.env.SIDE_DOMAIN}/dashboard/payment-canceled`,
      });
      console.log(session);
      res.send({ url: session.url });
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Zap is shifting shifting");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

// const express = require("express");
// const cors = require("cors");
// const app = express();
// require("dotenv").config();
// const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

// // Stripe init
// const stripe = require("stripe")(process.env.STRIPE_SECRET);

// const port = process.env.PORT || 5000;

// // middleware
// app.use(express.json());
// app.use(cors());

// // MongoDB
// const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.mulyrzf.mongodb.net/?retryWrites=true&w=majority`;

// const client = new MongoClient(uri, {
//   serverApi: {
//     version: ServerApiVersion.v1,
//     strict: true,
//     deprecationErrors: true,
//   },
// });

// async function run() {
//   try {
//     await client.connect();
//     const db = client.db("zap-shift-server");
//     const parcelsCollection = db.collection("parcels");

//     // ============================
//     //       GET MY PARCELS
//     // ============================
//     app.get("/parcels", async (req, res) => {
//       try {
//         const query = {};
//         const { email } = req.query;

//         if (email) {
//           query.senderEmail = email;
//         }

//         // const options = { sort: { createdAt: -1 } };
//         const result = await parcelsCollection.find(query, options).toArray();

//         res.send(result);
//       } catch (error) {
//         res.status(500).send({ error: error.message });
//       }
//     });

//     // ============================
//     //     GET SINGLE PARCEL
//     // ============================
//     app.get("/parcels/:id", async (req, res) => {
//       try {
//         const id = req.params.id;
//         const result = await parcelsCollection.findOne({_id: new ObjectId(id),
//         });

//         res.send(result);
//       } catch (error) {
//         res.status(500).send({ error: error.message });
//       }
//     });

//     // ============================
//     //       CREATE PARCEL
//     // ============================
//     app.post("/parcels", async (req, res) => {
//       try {
//         const parcel = req.body;
//         parcel.createdAt = new Date();

//         const result = await parcelsCollection.insertOne(parcel);
//         res.send(result);
//       } catch (error) {
//         res.status(500).send({ error: error.message });
//       }
//     });

//     // ============================
//     //       DELETE PARCEL
//     // ============================
//     app.delete("/parcels/:id", async (req, res) => {
//       try {
//         const id = req.params.id;

//         const result = await parcelsCollection.deleteOne({
//           _id: new ObjectId(id),
//         });

//         res.send(result);
//       } catch (error) {
//         res.status(500).send({ error: error.message });
//       }
//     });

//     // ============================
//     //     STRIPE PAYMENT
//     // ============================
//     app.post("/create-checkout-session", async (req, res) => {
//       try {
//         const paymentInfo = req.body;
//         const amount = Math.round(Number(paymentInfo.cost) * 100);

//         const session = await stripe.checkout.sessions.create({
//           line_items: [
//             {
//               price_data: {
//                 currency: "USD",
//                 unit_amount: amount,
//                 product_data: {
//                   name: paymentInfo.parcelName,
//                 },
//               },
//               quantity: 1,
//             },
//           ],
//           customer_email: paymentInfo.senderEmail,
//           mode: "payment",
//           metadata: {
//             parcelId: paymentInfo.parcelId,
//           },
//           success_url: `${process.env.SIDE_DOMAIN}/dashboard/payment-success`,
//           cancel_url: `${process.env.SIDE_DOMAIN}/dashboard/payment-canceled`,
//         });

//         res.send({ url: session.url });
//       } catch (error) {
//         console.log("Stripe Error:", error);
//         res.status(500).send({ error: error.message });
//       }
//     });

//     // Check DB connected
//     await client.db("admin").command({ ping: 1 });
//     console.log("MongoDB connected successfully!");
//   } catch (error) {
//     console.log("DB error:", error);
//   }
// }

// run().catch(console.dir);

// // ============================
// //         ROOT ROUTE
// // ============================
// app.get("/", (req, res) => {
//   res.send("Zap is shifting shifting");
// });

// // ============================
// //         SERVER START
// // ============================
// app.listen(port, () => {
//   console.log(`Server running on port ${port}`);
// });

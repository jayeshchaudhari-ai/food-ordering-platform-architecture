import mongoose from "mongoose";

let connectToDatabase = async () => {
    try {
        // Database connection URIs
        const IS_PRODUCTION = false; // Set to true for production, false for development

        const DEV_URI = "mongodb://localhost:27017/food-app-solo";
        const PROD_URI = process.env.MONGODB_URI; // Ensure this is set in your production environment

        const mongoUri = IS_PRODUCTION ? PROD_URI : DEV_URI;

        console.log(`Attempting to connect to ${IS_PRODUCTION ? 'PRODUCTION' : 'DEVELOPMENT'} database...`);

        const connect = await mongoose.connect(mongoUri, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });

        console.log("✅ Database connected successfully");
        console.log("DB NAME:", connect.connection.name);
        console.log("DB HOST:", connect.connection.host);
    } catch (error) {
        console.error("❌ Database connection failed:", error.message);
        process.exit(1);
    }
}

export { connectToDatabase }

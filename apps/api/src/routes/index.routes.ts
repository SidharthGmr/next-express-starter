import express from "express";
import accountRouter from "./authRoutes";
import userRouter from "./userRoutes";
import healthRouter from "./health.routes";
import categoryRouter from "./categoryRoutes";
import productRouter from "./productRoutes";
import dashboardRouter from "./dashboardRoutes";
import brandNameRouter from "./brandNameRoutes";
import masterEntryRouter from "./masterEntryRoutes";
import contactMessageRouter from "./contactMessageRoutes";
import emailTemplateRouter from "./emailTemplateRoutes";
import subscriberRouter from "./subscriberRoutes";
import notificationRouter from "./notificationRoutes";
import smmRouter from "./smmRoutes";

const routes = express.Router();

routes.use("/auth", accountRouter);
routes.use("/users", userRouter);
routes.use("/health", healthRouter);
routes.use("/categories", categoryRouter);
routes.use("/products", productRouter);
routes.use("/dashboard", dashboardRouter);
routes.use("/brand-names", brandNameRouter);
routes.use("/master-entries", masterEntryRouter);
routes.use("/contact-messages", contactMessageRouter);
routes.use("/email-templates", emailTemplateRouter);
routes.use("/subscribers", subscriberRouter);
routes.use("/notifications", notificationRouter);
routes.use("/smm", smmRouter);

export default routes;

import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyFAQPage from "./../legacy-routes/faq";
async function loadPage(){return prisma.page.findFirst({where:{slug:"faq",status:"PUBLISHED",deletedAt:null},include:{seo:true}})}
export async function generateMetadata():Promise<Metadata>{const page=await loadPage();return{title:page?.seo?.title??"FAQ",description:page?.seo?.description??undefined}}
export default async function FAQPage(){return <LegacyFAQPage/>}

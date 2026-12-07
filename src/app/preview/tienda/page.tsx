import { ShopBrowser } from "@/components/preview/ShopBrowser";

export default function PreviewShop() {
  return (
    <>
      <section className="mx-auto max-w-[1312px] px-5 pb-8 pt-10 md:px-8 md:pb-12 md:pt-16">
        <p className="pdr-eyebrow mb-4 text-(--pdr-sand)">Pide online · retira en tienda</p>
        <h1 className="pdr-serif text-[4.2rem] leading-[0.9] md:text-[8rem]">
          La tienda
        </h1>
      </section>
      <ShopBrowser />
    </>
  );
}

import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function ComingSoon() {
  return (
    <div className="h-[calc(100vh-180px)]">
      <div className="m-auto flex h-full w-full flex-col items-center justify-center px-4">
        <Card className="w-full max-w-md border-border/50 shadow-lg bg-linear-to-br from-violet-500/5 via-background to-fuchsia-500/5">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-12">
            <Spinner className="size-12 text-violet-500" />
            <h1 className="text-4xl leading-tight font-bold">Sắp ra mắt</h1>
            <p className="text-muted-foreground text-center">
              Trang này đang được xây dựng. <br />
              Vui lòng quay lại sau.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment"; // модуль CDK, который умеет брать локальные файлы и отправлять их в облако.
// импортируем два модуля для работі с CloudFront
import * as cloudFront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";

export class S3StudyStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const s3_bucket = new s3.Bucket(this, "MyWebsiteBucket", {
      // Поскольку файлы теперь будет раздавать CloudFront, нашей корзине больше не нужно быть веб-сервером и не нужно быть публичной.

      // websiteIndexDocument: "index.html",
      // publicReadAccess: true,
      // blockPublicAccess: new s3.BlockPublicAccess({
      //   blockPublicAcls: false,
      //   blockPublicPolicy: false,
      //   ignorePublicAcls: false,
      //   restrictPublicBuckets: false,
      // }),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // CDK, возьми всё содержимое папки my-website и загрузи в только что созданную корзину
    const bucketDeploy = new s3deploy.BucketDeployment(
      this,
      "DeployWebSiteFiles",
      {
        destinationBucket: s3_bucket,
        sources: [
          // придаю несколько проектов, как елементы массива
          s3deploy.Source.asset("./website-dist"), // у меня в папке website-dist находиться два проекта, я добавляю просто путь там где находяться мои проекты а aws сам разберёться сколько их там у меня. Но такой способ не совсем корректный, лучше исаользовать два отдельных источника с проектами для того что бы aws создал для каждого проекта независимый контейнер.
        ],
      },
    );

    // Теперь создаем саму глобальную сеть доставки CloudFront.
    const distribution = new cloudFront.Distribution(this, "MyDistribution", {
      // 1. Указываем, какой файл показывать при входе на сайт
      defaultRootObject: "index.html",

      // 2. Настраиваем поведение по умолчанию
      defaultBehavior: {
        // Указываем источник данных (наша приватная корзина)
        // CDK сам создаст секретный ключ (OAI), чтобы CloudFront мог читать закрытую корзину
        origin: new origins.S3Origin(s3_bucket),

        // Принудительно перенаправляем всех пользователей с HTTP на безопасный HTTPS
        viewerProtocolPolicy: cloudFront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
    });

    // Выводим ссылку в терминал
    new cdk.CfnOutput(this, "CloudFrontURL", { // и да переименовуем название переменной вывода с BucketWebsiteURL на CloudFrontURL
       
      // value: s3_bucket.bucketWebsiteUrl, // поскольку мы теперь берем доменное имя у дистрибьюции CloudFront переписіваем это значение
      // description: "This is address for my website",
      value: distribution.domainName,
      description: 'Безопасная ссылка на мой сайт через CloudFront',
    });
  }
}
